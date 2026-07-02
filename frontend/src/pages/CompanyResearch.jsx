import React, { useState } from "react";
import { api } from "@/api/client";
import { toast } from "sonner";
import { Sparkles, Loader2, ThumbsUp, ThumbsDown } from "lucide-react";

export default function CompanyResearch() {
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const research = async () => {
    if (!company) return;
    setLoading(true); setData(null);
    try {
      const { data } = await api.post("/ai/company-research", { company });
      setData(data);
    } catch { toast.error("AI failed"); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-6" data-testid="research-page">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Insights</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">AI Company Research</h1>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 flex gap-2">
        <input data-testid="cr-company" value={company} onChange={(e) => setCompany(e.target.value)} onKeyDown={(e) => e.key === "Enter" && research()} placeholder="e.g. Stripe, Airbnb, Notion" className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm" />
        <button data-testid="cr-research-btn" onClick={research} disabled={loading} className="glow-btn bg-foreground text-background rounded-lg px-4 py-2 text-sm flex items-center gap-2">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Researching…</> : <><Sparkles className="w-4 h-4" /> Research</>}
        </button>
      </div>

      {data && (
        <div className="grid lg:grid-cols-2 gap-4" data-testid="cr-results">
          <Card title="Overview"><p className="text-sm leading-relaxed">{data.overview}</p></Card>
          <Card title="Culture"><p className="text-sm leading-relaxed">{data.culture}</p></Card>
          <Card title="Products"><ul className="list-disc list-inside text-sm space-y-1">{(data.products || []).map((p, i) => <li key={i}>{p}</li>)}</ul></Card>
          <Card title="Recent news"><ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">{(data.recent_news || []).map((p, i) => <li key={i}>{p}</li>)}</ul></Card>
          <Card title="Interview tips"><ul className="list-disc list-inside text-sm space-y-1">{(data.interview_tips || []).map((p, i) => <li key={i}>{p}</li>)}</ul></Card>
          <Card title="Salary insights">
            <div className="grid grid-cols-3 gap-2 text-sm">
              <Info label="Junior" value={data.salary_insights?.junior} />
              <Info label="Mid" value={data.salary_insights?.mid} />
              <Info label="Senior" value={data.salary_insights?.senior} />
            </div>
          </Card>
          <Card title="Pros"><ul className="space-y-1 text-sm">{(data.pros || []).map((p, i) => <li key={i} className="flex items-start gap-2"><ThumbsUp className="w-3 h-3 mt-1 text-emerald-500" />{p}</li>)}</ul></Card>
          <Card title="Cons"><ul className="space-y-1 text-sm">{(data.cons || []).map((p, i) => <li key={i} className="flex items-start gap-2"><ThumbsDown className="w-3 h-3 mt-1 text-amber-500" />{p}</li>)}</ul></Card>
        </div>
      )}
    </div>
  );
}

function Card({ title, children }) { return (<div className="rounded-xl border border-border bg-card p-5"><div className="font-display font-semibold mb-3">{title}</div>{children}</div>); }
function Info({ label, value }) { return (<div className="p-3 border border-border rounded-lg"><div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div><div className="mt-1">{value || "—"}</div></div>); }
