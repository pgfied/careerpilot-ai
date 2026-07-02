import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import { toast } from "sonner";
import { Save } from "lucide-react";

export default function Profile() {
  const [profile, setProfile] = useState({ skills: [], preferred_roles: [], preferred_locations: [], education: [], experience: [] });
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/profile").then((r) => { setProfile({ ...r.data.profile, skills: r.data.profile?.skills || [], preferred_roles: r.data.profile?.preferred_roles || [], preferred_locations: r.data.profile?.preferred_locations || [], education: r.data.profile?.education || [], experience: r.data.profile?.experience || [] }); setUser(r.data.user); });
  }, []);

  const save = async () => {
    setLoading(true);
    try { await api.put("/profile", profile); toast.success("Profile saved"); } catch { toast.error("Failed"); }
    finally { setLoading(false); }
  };

  const setList = (key, value) => setProfile((p) => ({ ...p, [key]: value.split(",").map((v) => v.trim()).filter(Boolean) }));

  return (
    <div className="space-y-6" data-testid="profile-page">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Profile</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">{user?.name || "You"}</h1>
        <p className="text-muted-foreground mt-1">{user?.email}</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Resume">
          <textarea data-testid="profile-resume" rows={10} value={profile.resume_text || ""} onChange={(e) => setProfile({ ...profile, resume_text: e.target.value })} placeholder="Paste your master resume text here." className="w-full bg-background border border-input rounded-lg p-3 text-sm" />
        </Card>
        <Card title="Skills & preferences">
          <Field label="Skills"><input data-testid="profile-skills" defaultValue={(profile.skills || []).join(", ")} onBlur={(e) => setList("skills", e.target.value)} placeholder="react, product strategy, sql" className="input" /></Field>
          <Field label="Preferred roles"><input defaultValue={(profile.preferred_roles || []).join(", ")} onBlur={(e) => setList("preferred_roles", e.target.value)} className="input" /></Field>
          <Field label="Preferred locations"><input defaultValue={(profile.preferred_locations || []).join(", ")} onBlur={(e) => setList("preferred_locations", e.target.value)} className="input" /></Field>
          <Field label="Salary expectation"><input value={profile.salary_expectation || ""} onChange={(e) => setProfile({ ...profile, salary_expectation: e.target.value })} placeholder="$140k – $180k" className="input" /></Field>
        </Card>
        <Card title="Links">
          <Field label="LinkedIn"><input value={profile.linkedin || ""} onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })} placeholder="https://linkedin.com/in/…" className="input" /></Field>
          <Field label="Portfolio"><input value={profile.portfolio || ""} onChange={(e) => setProfile({ ...profile, portfolio: e.target.value })} placeholder="https://…" className="input" /></Field>
        </Card>
        <Card title="Experience (summary)">
          <textarea rows={6} value={JSON.stringify(profile.experience || [], null, 2)} onChange={(e) => { try { setProfile({ ...profile, experience: JSON.parse(e.target.value) }); } catch {} }} placeholder='[{"company":"…","role":"…","start":"…","end":"…"}]' className="w-full bg-background border border-input rounded-lg p-3 text-xs font-mono" />
        </Card>
        <Card title="Education (summary)">
          <textarea rows={6} value={JSON.stringify(profile.education || [], null, 2)} onChange={(e) => { try { setProfile({ ...profile, education: JSON.parse(e.target.value) }); } catch {} }} placeholder='[{"school":"…","degree":"…","year":"…"}]' className="w-full bg-background border border-input rounded-lg p-3 text-xs font-mono" />
        </Card>
      </div>

      <button data-testid="profile-save-btn" onClick={save} disabled={loading} className="glow-btn bg-foreground text-background rounded-lg px-4 py-2 text-sm flex items-center gap-2">
        <Save className="w-4 h-4" /> Save profile
      </button>
      <style>{`.input{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--input));border-radius:.5rem;padding:.5rem .75rem;font-size:.875rem;outline:none}`}</style>
    </div>
  );
}

function Card({ title, children }) { return (<div className="rounded-xl border border-border bg-card p-5 space-y-3"><div className="font-display font-semibold">{title}</div>{children}</div>); }
function Field({ label, children }) { return (<div><label className="text-xs text-muted-foreground">{label}</label><div className="mt-1">{children}</div></div>); }
