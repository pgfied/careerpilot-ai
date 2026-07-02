from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Form, Cookie, Header
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import json
import logging
import uuid
import bcrypt
import jwt as pyjwt
import requests as req_lib
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Any, Dict
from datetime import datetime, timezone, timedelta
from pypdf import PdfReader
from emergentintegrations.llm.chat import LlmChat, UserMessage


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
JWT_SECRET = os.environ['JWT_SECRET']
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="CareerPilot AI")
api = APIRouter(prefix="/api")

# ----------------- Helpers -----------------

def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str = "id") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def hash_password(pwd: str) -> str:
    return bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode()


def verify_password(pwd: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pwd.encode(), hashed.encode())
    except Exception:
        return False


def create_jwt(user_id: str) -> str:
    payload = {"user_id": user_id, "exp": now_utc() + timedelta(days=7), "iat": now_utc()}
    return pyjwt.encode(payload, JWT_SECRET, algorithm="HS256")


async def get_user_by_token(token: str) -> Optional[dict]:
    # Try JWT first
    try:
        data = pyjwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user = await db.users.find_one({"user_id": data["user_id"]}, {"_id": 0, "password_hash": 0})
        if user:
            return user
    except Exception:
        pass
    # Try session_token from user_sessions (Emergent Auth)
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if session:
        expires_at = session.get("expires_at")
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        if expires_at and expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at and expires_at > now_utc():
            user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0, "password_hash": 0})
            return user
    return None


async def current_user(
    request: Request,
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None),
) -> dict:
    token = session_token
    if not token and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    user = await get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return user


# ----------------- Models -----------------

class SignupIn(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class ForgotIn(BaseModel):
    email: EmailStr

class SessionIn(BaseModel):
    session_id: str


class JobIn(BaseModel):
    company: str
    role: str
    status: str = "saved"
    salary: Optional[str] = ""
    location: Optional[str] = ""
    notes: Optional[str] = ""
    application_date: Optional[str] = None
    interview_date: Optional[str] = None
    priority: str = "medium"
    tags: List[str] = []
    url: Optional[str] = ""

class JobUpdate(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    salary: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None
    application_date: Optional[str] = None
    interview_date: Optional[str] = None
    priority: Optional[str] = None
    tags: Optional[List[str]] = None
    url: Optional[str] = None


class EventIn(BaseModel):
    title: str
    type: str  # interview | deadline | follow_up | assessment
    date: str  # ISO
    company: Optional[str] = ""
    notes: Optional[str] = ""

class ProfileIn(BaseModel):
    resume_text: Optional[str] = None
    skills: Optional[List[str]] = None
    education: Optional[List[Dict[str, Any]]] = None
    experience: Optional[List[Dict[str, Any]]] = None
    portfolio: Optional[str] = None
    linkedin: Optional[str] = None
    preferred_roles: Optional[List[str]] = None
    preferred_locations: Optional[List[str]] = None
    salary_expectation: Optional[str] = None

class CoverLetterIn(BaseModel):
    company: str
    role: str
    job_description: str
    tone: str = "professional"

class InterviewPrepIn(BaseModel):
    role: str
    company: Optional[str] = ""
    focus: Optional[str] = "all"  # all | hr | behavioural | technical | case

class CompanyResearchIn(BaseModel):
    company: str

class CoachChatIn(BaseModel):
    message: str
    session_id: Optional[str] = None

class MockInterviewIn(BaseModel):
    role: str
    message: str
    session_id: Optional[str] = None


# ----------------- LLM helper -----------------

async def llm_json(system: str, prompt: str) -> Any:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=new_id("llm"),
        system_message=system + "\n\nAlways respond with ONLY valid JSON. Do not wrap in markdown. Do not add explanations.",
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")
    resp = await chat.send_message(UserMessage(text=prompt))
    text = resp if isinstance(resp, str) else str(resp)
    # strip code fences if present
    text = text.strip()
    if text.startswith("```"):
        text = text.split("```", 2)[1]
        if text.startswith("json"):
            text = text[4:]
        text = text.strip()
        if text.endswith("```"):
            text = text[:-3].strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start >= 0 and end > start:
            return json.loads(text[start:end+1])
        raise


async def llm_text(system: str, prompt: str, session_id: Optional[str] = None) -> str:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id or new_id("llm"),
        system_message=system,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")
    resp = await chat.send_message(UserMessage(text=prompt))
    return resp if isinstance(resp, str) else str(resp)


# ----------------- Auth routes -----------------

@api.post("/auth/signup")
async def signup(data: SignupIn, response: Response):
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = new_id("user")
    doc = {
        "user_id": user_id,
        "email": data.email.lower(),
        "name": data.name,
        "picture": "",
        "password_hash": hash_password(data.password),
        "auth_provider": "password",
        "created_at": now_utc().isoformat(),
    }
    await db.users.insert_one(doc)
    token = create_jwt(user_id)
    response.set_cookie("session_token", token, max_age=7*24*3600, httponly=True, secure=True, samesite="none", path="/")
    return {"user": {"user_id": user_id, "email": data.email.lower(), "name": data.name, "picture": ""}, "token": token}


@api.post("/auth/login")
async def login(data: LoginIn, response: Response):
    user = await db.users.find_one({"email": data.email.lower()})
    if not user or not user.get("password_hash") or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_jwt(user["user_id"])
    response.set_cookie("session_token", token, max_age=7*24*3600, httponly=True, secure=True, samesite="none", path="/")
    return {
        "user": {"user_id": user["user_id"], "email": user["email"], "name": user["name"], "picture": user.get("picture", "")},
        "token": token,
    }


@api.post("/auth/forgot")
async def forgot(data: ForgotIn):
    user = await db.users.find_one({"email": data.email.lower()}, {"_id": 0})
    # Always return success for security
    return {"ok": True, "message": "If an account exists, a reset link has been sent.", "demo_exists": bool(user)}


@api.post("/auth/google/session")
async def google_session(data: SessionIn, response: Response):
    """Exchange Emergent session_id for a session_token and create/lookup user."""
    try:
        r = req_lib.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": data.session_id},
            timeout=15,
        )
        r.raise_for_status()
        info = r.json()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to verify session: {e}")

    email = info.get("email", "").lower()
    name = info.get("name") or email.split("@")[0]
    picture = info.get("picture", "")
    session_token = info.get("session_token")
    if not email or not session_token:
        raise HTTPException(status_code=400, detail="Invalid session data")

    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        user_id = new_id("user")
        user_doc = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "auth_provider": "google",
            "created_at": now_utc().isoformat(),
        }
        await db.users.insert_one(user_doc)
        user = user_doc
    else:
        await db.users.update_one({"user_id": user["user_id"]}, {"$set": {"name": name, "picture": picture}})

    # store session
    await db.user_sessions.insert_one({
        "user_id": user["user_id"],
        "session_token": session_token,
        "expires_at": (now_utc() + timedelta(days=7)).isoformat(),
        "created_at": now_utc().isoformat(),
    })

    response.set_cookie("session_token", session_token, max_age=7*24*3600, httponly=True, secure=True, samesite="none", path="/")
    return {
        "user": {"user_id": user["user_id"], "email": user["email"], "name": name, "picture": picture},
        "token": session_token,
    }


@api.get("/auth/me")
async def me(user: dict = Depends(current_user)):
    return {"user": {"user_id": user["user_id"], "email": user["email"], "name": user["name"], "picture": user.get("picture", "")}}


@api.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(None)):
    if session_token:
        await db.user_sessions.delete_many({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}


# ----------------- Dashboard -----------------

@api.get("/dashboard/stats")
async def dashboard_stats(user: dict = Depends(current_user)):
    uid = user["user_id"]
    jobs = await db.jobs.find({"user_id": uid}, {"_id": 0}).to_list(1000)
    by_status = {}
    for j in jobs:
        by_status[j.get("status", "saved")] = by_status.get(j.get("status", "saved"), 0) + 1

    # Weekly activity (last 7 days by created_at)
    weekly = []
    for i in range(6, -1, -1):
        day = (now_utc() - timedelta(days=i)).date()
        count = sum(1 for j in jobs if (j.get("created_at", "")[:10] == day.isoformat()))
        weekly.append({"day": day.strftime("%a"), "applications": count})

    # Applications over time (last 30 days)
    over_time = []
    for i in range(29, -1, -1):
        day = (now_utc() - timedelta(days=i)).date()
        count = sum(1 for j in jobs if (j.get("created_at", "")[:10] <= day.isoformat() and j.get("status") in ("applied", "assessment", "interview", "offer", "rejected")))
        over_time.append({"date": day.isoformat(), "total": count})

    # Resume match scores history
    matches = await db.resume_analyses.find({"user_id": uid}, {"_id": 0}).sort("created_at", -1).to_list(10)
    match_scores = [{"label": m.get("job_title", "Job")[:20], "score": m.get("match_score", 0)} for m in reversed(matches)]
    avg_match = round(sum(m["score"] for m in match_scores) / len(match_scores), 1) if match_scores else 0

    # Upcoming interviews
    events = await db.events.find({"user_id": uid, "type": "interview"}, {"_id": 0}).to_list(200)
    upcoming = sorted([e for e in events if e.get("date", "") >= now_utc().date().isoformat()], key=lambda e: e["date"])[:5]

    return {
        "kpis": {
            "applied": by_status.get("applied", 0) + by_status.get("assessment", 0) + by_status.get("interview", 0) + by_status.get("offer", 0) + by_status.get("rejected", 0),
            "interviews": by_status.get("interview", 0),
            "offers": by_status.get("offer", 0),
            "rejections": by_status.get("rejected", 0),
            "avg_match": avg_match,
        },
        "status_breakdown": [{"status": k, "value": v} for k, v in by_status.items()],
        "weekly": weekly,
        "over_time": over_time,
        "match_scores": match_scores,
        "upcoming_interviews": upcoming,
        "recommendations": [
            {"id": "rec1", "title": "Polish your resume", "description": "Your average match is below 75%. Tailor bullets to top JDs.", "action": "resume"},
            {"id": "rec2", "title": "Follow up on applications", "description": "You have applications older than 7 days without responses.", "action": "tracker"},
            {"id": "rec3", "title": "Prepare for interviews", "description": "Run a mock interview to warm up.", "action": "interview"},
        ],
    }


# ----------------- Jobs -----------------

@api.get("/jobs")
async def list_jobs(user: dict = Depends(current_user)):
    jobs = await db.jobs.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    return {"jobs": jobs}

@api.post("/jobs")
async def create_job(data: JobIn, user: dict = Depends(current_user)):
    job = data.model_dump()
    job.update({
        "job_id": new_id("job"),
        "user_id": user["user_id"],
        "created_at": now_utc().isoformat(),
        "updated_at": now_utc().isoformat(),
    })
    await db.jobs.insert_one(job)
    job.pop("_id", None)
    return job

@api.put("/jobs/{job_id}")
async def update_job(job_id: str, data: JobUpdate, user: dict = Depends(current_user)):
    update = {k: v for k, v in data.model_dump().items() if v is not None}
    update["updated_at"] = now_utc().isoformat()
    result = await db.jobs.update_one({"job_id": job_id, "user_id": user["user_id"]}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    job = await db.jobs.find_one({"job_id": job_id}, {"_id": 0})
    return job

@api.delete("/jobs/{job_id}")
async def delete_job(job_id: str, user: dict = Depends(current_user)):
    await db.jobs.delete_one({"job_id": job_id, "user_id": user["user_id"]})
    return {"ok": True}


# ----------------- Events (Calendar) -----------------

@api.get("/events")
async def list_events(user: dict = Depends(current_user)):
    events = await db.events.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(500)
    return {"events": events}

@api.post("/events")
async def create_event(data: EventIn, user: dict = Depends(current_user)):
    e = data.model_dump()
    e.update({
        "event_id": new_id("evt"),
        "user_id": user["user_id"],
        "created_at": now_utc().isoformat(),
    })
    await db.events.insert_one(e)
    e.pop("_id", None)
    return e

@api.delete("/events/{event_id}")
async def delete_event(event_id: str, user: dict = Depends(current_user)):
    await db.events.delete_one({"event_id": event_id, "user_id": user["user_id"]})
    return {"ok": True}


# ----------------- Profile -----------------

@api.get("/profile")
async def get_profile(user: dict = Depends(current_user)):
    p = await db.profiles.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not p:
        p = {"user_id": user["user_id"]}
    return {"profile": p, "user": {"name": user["name"], "email": user["email"], "picture": user.get("picture", "")}}

@api.put("/profile")
async def update_profile(data: ProfileIn, user: dict = Depends(current_user)):
    payload = {k: v for k, v in data.model_dump().items() if v is not None}
    payload["updated_at"] = now_utc().isoformat()
    await db.profiles.update_one({"user_id": user["user_id"]}, {"$set": payload, "$setOnInsert": {"user_id": user["user_id"], "created_at": now_utc().isoformat()}}, upsert=True)
    p = await db.profiles.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return {"profile": p}


# ----------------- Notifications -----------------

@api.get("/notifications")
async def notifications(user: dict = Depends(current_user)):
    uid = user["user_id"]
    events = await db.events.find({"user_id": uid, "type": "interview"}, {"_id": 0}).to_list(200)
    jobs = await db.jobs.find({"user_id": uid}, {"_id": 0}).to_list(1000)
    notes = []
    today = now_utc().date()
    for e in events:
        try:
            d = datetime.fromisoformat(e["date"]).date() if "T" not in e["date"] else datetime.fromisoformat(e["date"]).date()
        except Exception:
            continue
        if 0 <= (d - today).days <= 1:
            notes.append({"id": new_id("n"), "type": "interview", "title": f"Interview tomorrow at {e.get('company','')}", "description": e.get("title", ""), "date": e["date"]})
    old_applied = [j for j in jobs if j.get("status") == "applied" and j.get("updated_at", "") < (now_utc() - timedelta(days=7)).isoformat()]
    for j in old_applied[:3]:
        notes.append({"id": new_id("n"), "type": "follow_up", "title": f"Follow-up pending: {j['company']}", "description": f"You applied to {j['role']} 7+ days ago.", "date": j.get("updated_at")})
    notes.append({"id": new_id("n"), "type": "tip", "title": "Weekly progress", "description": f"You have {len([j for j in jobs if j.get('status') != 'saved'])} active applications.", "date": now_utc().isoformat()})
    notes.append({"id": new_id("n"), "type": "resume", "title": "Resume improvement", "description": "Run the resume analyzer against a recent JD to boost your score.", "date": now_utc().isoformat()})
    return {"notifications": notes}


# ----------------- AI: Resume Analyzer -----------------

@api.post("/ai/resume-analyze")
async def resume_analyze(
    user: dict = Depends(current_user),
    resume_file: Optional[UploadFile] = File(None),
    resume_text: Optional[str] = Form(None),
    job_description: str = Form(...),
    job_title: Optional[str] = Form(""),
):
    text = ""
    if resume_file is not None:
        content = await resume_file.read()
        try:
            reader = PdfReader(io.BytesIO(content))
            text = "\n".join((p.extract_text() or "") for p in reader.pages)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Could not parse PDF: {e}")
    if not text and resume_text:
        text = resume_text
    if not text:
        raise HTTPException(status_code=400, detail="Please provide a resume PDF or text.")

    system = "You are an expert ATS and career coach. Analyse resumes vs job descriptions."
    prompt = f"""Analyse this resume against the job description and return JSON with this exact schema:
{{
  "match_score": <int 0-100>,
  "overall_score": <int 0-100>,
  "missing_skills": [<string>],
  "matched_skills": [<string>],
  "weak_bullets": [{{"original": <string>, "issue": <string>, "rewrite": <string>}}],
  "recommended_keywords": [<string>],
  "ats_improvements": [<string>],
  "summary": <string 2 sentences>
}}

Resume:
---
{text[:6000]}
---

Job description:
---
{job_description[:4000]}
---
"""
    try:
        data = await llm_json(system, prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {e}")

    record = {
        "analysis_id": new_id("res"),
        "user_id": user["user_id"],
        "job_title": job_title or "Analysis",
        "match_score": int(data.get("match_score", 0)),
        "created_at": now_utc().isoformat(),
        **data,
    }
    await db.resume_analyses.insert_one(dict(record))
    record.pop("_id", None)
    return record


@api.get("/ai/resume-history")
async def resume_history(user: dict = Depends(current_user)):
    items = await db.resume_analyses.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(20)
    return {"analyses": items}


# ----------------- AI: Cover Letter -----------------

@api.post("/ai/cover-letter")
async def cover_letter(data: CoverLetterIn, user: dict = Depends(current_user)):
    system = "You are a top-tier career writer. Produce polished, specific cover letters."
    tone_map = {"professional": "professional and confident", "friendly": "warm and friendly", "enthusiastic": "energetic and enthusiastic", "formal": "formal and precise"}
    tone_desc = tone_map.get(data.tone, "professional")
    prompt = f"""Write a cover letter for the applicant applying to {data.role} at {data.company}. Tone: {tone_desc}.
Applicant name: {user['name']}.
Address it professionally. Do NOT include placeholder tokens like [Your Name] – use the applicant name.
Length: 250-350 words. Return plain text only (no JSON, no markdown).

Job description:
{data.job_description[:3500]}
"""
    try:
        text = await llm_text(system, prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI failed: {e}")
    return {"cover_letter": text.strip()}


# ----------------- AI: Interview Prep -----------------

@api.post("/ai/interview-prep")
async def interview_prep(data: InterviewPrepIn, user: dict = Depends(current_user)):
    system = "You are a senior interview coach preparing candidates."
    prompt = f"""Generate interview questions and STAR sample answers for a {data.role} role at {data.company or 'a top company'}.
Return JSON only with this schema:
{{
  "hr": [{{"question": <string>, "answer": <string>}}],
  "behavioural": [{{"question": <string>, "answer": <string>, "star": {{"situation": <string>, "task": <string>, "action": <string>, "result": <string>}}}}],
  "technical": [{{"question": <string>, "answer": <string>}}],
  "case": [{{"question": <string>, "answer": <string>}}]
}}
Provide 4 questions per category. Keep answers concise (60-100 words).
"""
    try:
        return await llm_json(system, prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI failed: {e}")


@api.post("/ai/mock-interview")
async def mock_interview(data: MockInterviewIn, user: dict = Depends(current_user)):
    sid = data.session_id or new_id("mi")
    system = f"You are a professional interviewer for a {data.role} role. Ask one question at a time. Give brief constructive feedback after each answer, then ask the next question. Keep responses under 120 words."
    try:
        text = await llm_text(system, data.message, session_id=sid)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI failed: {e}")
    return {"reply": text.strip(), "session_id": sid}


# ----------------- AI: Company Research -----------------

@api.post("/ai/company-research")
async def company_research(data: CompanyResearchIn, user: dict = Depends(current_user)):
    system = "You are a career research analyst. Provide structured, factual company insights for job seekers."
    prompt = f"""Provide a research briefing on {data.company} in JSON:
{{
  "overview": <string 2-3 sentences>,
  "products": [<string>],
  "culture": <string>,
  "recent_news": [<string>],
  "interview_tips": [<string>],
  "salary_insights": {{"junior": <string>, "mid": <string>, "senior": <string>}},
  "pros": [<string>],
  "cons": [<string>]
}}
Return JSON only."""
    try:
        return await llm_json(system, prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI failed: {e}")


# ----------------- AI: Career Coach chat -----------------

@api.post("/ai/coach")
async def coach(data: CoachChatIn, user: dict = Depends(current_user)):
    sid = data.session_id or new_id("coach")
    system = "You are CareerPilot Coach — a warm, actionable career mentor. Help with resume, career strategy, salary negotiation, interview prep, portfolio feedback, and job search tactics. Keep answers concise (under 200 words) with bullet points where useful."
    try:
        text = await llm_text(system, data.message, session_id=sid)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI failed: {e}")

    # Persist chat
    await db.coach_messages.insert_many([
        {"session_id": sid, "user_id": user["user_id"], "role": "user", "content": data.message, "created_at": now_utc().isoformat()},
        {"session_id": sid, "user_id": user["user_id"], "role": "assistant", "content": text, "created_at": now_utc().isoformat()},
    ])
    return {"reply": text.strip(), "session_id": sid}


@api.get("/ai/coach/history")
async def coach_history(session_id: str, user: dict = Depends(current_user)):
    msgs = await db.coach_messages.find({"user_id": user["user_id"], "session_id": session_id}, {"_id": 0}).sort("created_at", 1).to_list(200)
    return {"messages": msgs}


# ----------------- Data export / delete -----------------

@api.get("/user/export")
async def export_data(user: dict = Depends(current_user)):
    uid = user["user_id"]
    data = {
        "user": user,
        "profile": await db.profiles.find_one({"user_id": uid}, {"_id": 0}),
        "jobs": await db.jobs.find({"user_id": uid}, {"_id": 0}).to_list(1000),
        "events": await db.events.find({"user_id": uid}, {"_id": 0}).to_list(500),
        "resume_analyses": await db.resume_analyses.find({"user_id": uid}, {"_id": 0}).to_list(50),
    }
    return data


@api.delete("/user/account")
async def delete_account(user: dict = Depends(current_user), response: Response = None):
    uid = user["user_id"]
    for col in ("users", "user_sessions", "profiles", "jobs", "events", "resume_analyses", "coach_messages"):
        await db[col].delete_many({"user_id": uid})
    await db.users.delete_many({"user_id": uid})
    return {"ok": True}


@api.get("/")
async def root():
    return {"service": "CareerPilot AI", "status": "ok"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
