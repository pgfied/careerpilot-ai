import React, { useState } from "react";
import { api } from "@/api/client";
import { toast } from "sonner";
import { Copy, Sparkles, Loader2 } from "lucide-react";

const TONES = [
  { id: "professional", label: "Professional" },
  { id: "friendly", label: "Friendly" },
  { id: "enthusiastic", label: "Enthusiastic" },
  { id: "formal", label: "Formal" },
];

export default function CoverLetter() {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jd, setJd] = useState("");
  const [tone, setTone] = useState("professional");
  const [letter, setLetter] = useState("");
  const [loading, setLoading] = useState(false);

  const onGenerate = async () => {
    if (!company || !role || !jd) return toast.error("Fill company, role, and JD.");
    setLoading(true);
    try {
      const { data } = await api.post("/ai/cover-letter", { company, role, job_description: jd, tone });
      setLetter(data.cover_letter);
    } catch (e) { toast.error(e?.response?.data?.detail || "Failed"); }
    finally { setLoading(false); }
  };

  const copy = async () => { await navigator.clipboard.writeText(letter); toast.success("Copied to clipboard"); };

  return (
    <div className="space-y-6" data-testid="cover-letter-page">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">AI Writing</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Cover Letter Generator</h1>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground">Company</label>
              <input data-testid="cl-company" value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm" placeholder="Stripe" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Role</label>
              <input data-testid="cl-role" value={role} onChange={(e) => setRole(e.target.value)} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm" placeholder="Product Manager" />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Tone</label>
            <div className="mt-1 flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button key={t.id} data-testid={`cl-tone-${t.id}`} type="button" onClick={() => setTone(t.id)} className={`text-xs px-3 py-1.5 rounded-full border ${tone === t.id ? "bg-foreground text-background border-foreground" : "border-border hover:bg-secondary"}`}>{t.label}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Job description</label>
            <textarea data-testid="cl-jd" rows={10} value={jd} onChange={(e) => setJd(e.target.value)} className="mt-1 w-full bg-background border border-input rounded-lg p-3 text-sm" placeholder="Paste JD…" />
          </div>
          <button data-testid="cl-generate-btn" onClick={onGenerate} disabled={loading} className="glow-btn w-full bg-foreground text-background rounded-lg py-2.5 text-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</> : <><Sparkles className="w-4 h-4" /> Generate</>}
          </button>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <div className="font-display font-semibold">Draft</div>
            <button onClick={copy} disabled={!letter} data-testid="cl-copy-btn" className="text-xs flex items-center gap-1 px-2 py-1 rounded border border-border hover:bg-secondary disabled:opacity-40"><Copy className="w-3 h-3" /> Copy</button>
          </div>
          <textarea data-testid="cl-output" value={letter} onChange={(e) => setLetter(e.target.value)} rows={18} placeholder="Your generated cover letter will appear here…" className="flex-1 bg-background border border-input rounded-lg p-3 text-sm font-mono whitespace-pre-wrap" />
        </div>
      </div>
    </div>
  );
}
