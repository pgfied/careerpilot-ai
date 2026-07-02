import React, { useState } from "react";
import { api } from "@/api/client";
import { toast } from "sonner";
import { Upload, Loader2, Sparkles, Check, AlertTriangle } from "lucide-react";

export default function ResumeAnalyzer() {
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState("");
  const [jd, setJd] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file && !resumeText.trim()) return toast.error("Please upload a resume PDF or paste resume text.");
    if (!jd.trim()) return toast.error("Please paste a job description.");
    setLoading(true);
    setResult(null);
    try {
      const fd = new FormData();
      if (file) fd.append("resume_file", file);
      if (resumeText.trim()) fd.append("resume_text", resumeText);
      fd.append("job_description", jd);
      fd.append("job_title", title);
      const { data } = await api.post("/ai/resume-analyze", fd);
      setResult(data);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Analysis failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6" data-testid="resume-page">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">AI Resume</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Resume Analyzer</h1>
        <p className="text-muted-foreground mt-1">Upload a PDF (or paste text) + the JD to get a tailored breakdown.</p>
      </div>

      <form onSubmit={onSubmit} className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <label className="text-xs text-muted-foreground">Resume PDF (recommended)</label>
          <label className="flex items-center gap-3 p-4 border border-dashed border-border rounded-lg cursor-pointer hover:border-foreground/40 transition-colors" data-testid="resume-upload">
            <Upload className="w-4 h-4" />
            <span className="text-sm">{file ? file.name : "Click to upload PDF"}</span>
            <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" data-testid="resume-file-input" />
          </label>
          <div className="text-xs text-muted-foreground text-center">— or paste resume text —</div>
          <textarea data-testid="resume-text" value={resumeText} onChange={(e) => setResumeText(e.target.value)} rows={6} placeholder="Paste your resume text here…" className="w-full bg-background border border-input rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring" />
          <input data-testid="resume-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Label (e.g. Senior PM @ Stripe)" className="w-full bg-background border border-input rounded-lg px-3 py-2 text-sm" />
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <label className="text-xs text-muted-foreground">Job description</label>
          <textarea data-testid="resume-jd" required value={jd} onChange={(e) => setJd(e.target.value)} rows={12} placeholder="Paste the job description…" className="w-full bg-background border border-input rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring" />
          <button data-testid="resume-analyze-btn" disabled={loading} className="glow-btn w-full bg-foreground text-background rounded-lg py-2.5 text-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing…</> : <><Sparkles className="w-4 h-4" /> Analyze with AI</>}
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-4" data-testid="resume-result">
          <div className="grid sm:grid-cols-2 gap-4">
            <ScoreCard label="Match Score" score={result.match_score} testId="match-score" />
            <ScoreCard label="Overall Resume Score" score={result.overall_score} testId="overall-score" />
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Summary</div>
            <p className="text-sm">{result.summary}</p>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <ListCard title="Matched skills" items={result.matched_skills} icon={Check} tone="success" testId="matched-skills" />
            <ListCard title="Missing skills" items={result.missing_skills} icon={AlertTriangle} tone="warn" testId="missing-skills" />
          </div>

          <div className="rounded-xl border border-border bg-card p-5" data-testid="weak-bullets">
            <div className="font-display font-semibold mb-3">Weak bullet points</div>
            <ul className="space-y-3">
              {(result.weak_bullets || []).map((b, i) => (
                <li key={i} className="p-3 rounded-lg border border-border">
                  <div className="text-xs text-muted-foreground mb-1">Original</div>
                  <p className="text-sm line-through opacity-70">{b.original}</p>
                  <div className="text-xs text-muted-foreground mt-2 mb-1">Issue</div>
                  <p className="text-sm">{b.issue}</p>
                  <div className="text-xs text-muted-foreground mt-2 mb-1">Rewrite</div>
                  <p className="text-sm font-medium">{b.rewrite}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <ListCard title="Recommended keywords" items={result.recommended_keywords} testId="keywords" />
            <ListCard title="ATS improvements" items={result.ats_improvements} testId="ats-improvements" />
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreCard({ label, score, testId }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5" data-testid={testId}>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 flex items-end gap-2">
        <div className="font-display text-4xl font-semibold">{score ?? 0}</div>
        <div className="text-sm text-muted-foreground pb-1">/ 100</div>
      </div>
      <div className="mt-3 h-2 rounded bg-secondary overflow-hidden">
        <div className="h-full bg-foreground transition-all" style={{ width: `${score || 0}%` }} />
      </div>
    </div>
  );
}

function ListCard({ title, items = [], icon: Icon, tone, testId }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5" data-testid={testId}>
      <div className="font-display font-semibold mb-3">{title}</div>
      {items.length === 0 ? <div className="text-sm text-muted-foreground">—</div> : (
        <ul className="flex flex-wrap gap-2">
          {items.map((it, i) => (
            <li key={i} className={`px-2.5 py-1 text-xs rounded-full border ${tone === "success" ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5" : tone === "warn" ? "border-amber-500/30 text-amber-500 bg-amber-500/5" : "border-border"}`}>
              {Icon && <Icon className="w-3 h-3 inline mr-1" />} {it}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
