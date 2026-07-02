import React, { useState, useRef, useEffect } from "react";
import { api } from "@/api/client";
import { toast } from "sonner";
import { Sparkles, Loader2, Send, Bot, User } from "lucide-react";

const CATEGORIES = [
  { id: "hr", label: "HR" },
  { id: "behavioural", label: "Behavioural" },
  { id: "technical", label: "Technical" },
  { id: "case", label: "Case" },
];

export default function InterviewPrep() {
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("hr");

  const [mockMode, setMockMode] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [session, setSession] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  const generate = async () => {
    if (!role) return toast.error("Enter a role.");
    setLoading(true); setData(null);
    try {
      const { data } = await api.post("/ai/interview-prep", { role, company });
      setData(data);
    } catch (e) { toast.error("Failed to generate"); }
    finally { setLoading(false); }
  };

  const sendMock = async () => {
    if (!role) return toast.error("Enter a role first.");
    if (!input.trim()) return;
    const my = { role: "user", content: input };
    setMessages((m) => [...m, my]);
    setInput(""); setSending(true);
    try {
      const { data } = await api.post("/ai/mock-interview", { role, message: my.content, session_id: session });
      setSession(data.session_id);
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch { toast.error("Something went wrong"); }
    finally { setSending(false); }
  };

  const startMock = async () => {
    if (!role) return toast.error("Enter a role first.");
    setMockMode(true);
    setMessages([]); setSession(null); setSending(true);
    try {
      const { data } = await api.post("/ai/mock-interview", { role, message: "Please start the mock interview with your first question." });
      setSession(data.session_id);
      setMessages([{ role: "assistant", content: data.reply }]);
    } catch { toast.error("Failed to start"); }
    finally { setSending(false); }
  };

  const items = data?.[tab] || [];

  return (
    <div className="space-y-6" data-testid="interview-page">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">AI Prep</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Interview Preparation</h1>
        </div>
        <div className="flex gap-2">
          <button data-testid="mock-mode-btn" onClick={startMock} className="text-sm px-3 py-2 rounded-lg border border-border hover:bg-secondary flex items-center gap-2"><Bot className="w-4 h-4" /> Mock interview</button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <input data-testid="ip-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role (e.g. Senior PM)" className="bg-background border border-input rounded-lg px-3 py-2 text-sm" />
          <input data-testid="ip-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company (optional)" className="bg-background border border-input rounded-lg px-3 py-2 text-sm" />
        </div>
        <button data-testid="ip-generate-btn" onClick={generate} disabled={loading} className="glow-btn bg-foreground text-background rounded-lg py-2 px-4 text-sm font-medium disabled:opacity-60 flex items-center gap-2">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</> : <><Sparkles className="w-4 h-4" /> Generate questions</>}
        </button>
      </div>

      {data && (
        <div className="rounded-xl border border-border bg-card p-5" data-testid="ip-results">
          <div className="flex gap-2 mb-4 flex-wrap">
            {CATEGORIES.map((c) => (
              <button key={c.id} data-testid={`ip-tab-${c.id}`} onClick={() => setTab(c.id)} className={`text-xs px-3 py-1.5 rounded-full border ${tab === c.id ? "bg-foreground text-background border-foreground" : "border-border hover:bg-secondary"}`}>{c.label} · {data[c.id]?.length || 0}</button>
            ))}
          </div>
          <ul className="space-y-4">
            {items.map((q, i) => (
              <li key={i} className="p-4 border border-border rounded-lg">
                <div className="text-sm font-medium">Q: {q.question}</div>
                <div className="text-xs text-muted-foreground mt-1 mb-1">Suggested answer</div>
                <p className="text-sm">{q.answer}</p>
                {q.star && (
                  <div className="mt-3 grid sm:grid-cols-4 gap-2 text-xs">
                    {["situation", "task", "action", "result"].map((s) => (
                      <div key={s} className="p-2 rounded border border-border">
                        <div className="uppercase tracking-wider text-muted-foreground text-[10px]">{s}</div>
                        <div className="mt-1">{q.star[s]}</div>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {mockMode && (
        <div className="rounded-xl border border-border bg-card overflow-hidden" data-testid="mock-panel">
          <div className="border-b border-border p-4 flex items-center justify-between">
            <div className="flex items-center gap-2"><Bot className="w-4 h-4" /><span className="font-display font-semibold">Mock Interview — {role || "Role"}</span></div>
            <button onClick={() => setMockMode(false)} className="text-xs text-muted-foreground hover:text-foreground">Close</button>
          </div>
          <div ref={scrollRef} className="h-[420px] overflow-y-auto p-5 space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
                {m.role !== "user" && <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center"><Bot className="w-3.5 h-3.5" /></div>}
                <div className={`${m.role === "user" ? "bg-foreground text-background rounded-2xl rounded-tr-sm" : "bg-transparent border-l-2 border-foreground/60 pl-4"} p-3 max-w-[80%] text-sm whitespace-pre-wrap`}>{m.content}</div>
                {m.role === "user" && <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center"><User className="w-3.5 h-3.5" /></div>}
              </div>
            ))}
            {sending && <div className="text-xs text-muted-foreground flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" /> thinking…</div>}
          </div>
          <div className="border-t border-border p-3 flex gap-2">
            <input data-testid="mock-input" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendMock()} placeholder="Type your answer…" className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm" />
            <button data-testid="mock-send-btn" onClick={sendMock} disabled={sending} className="glow-btn bg-foreground text-background rounded-lg px-3 py-2 text-sm flex items-center gap-1"><Send className="w-4 h-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
