import React, { useEffect, useRef, useState } from "react";
import { api } from "@/api/client";
import { Send, Sparkles, Loader2, Bot, User } from "lucide-react";
import { toast } from "sonner";

const SUGGESTIONS = [
  "How do I negotiate salary for a senior PM role?",
  "Review my resume strategy for FAANG.",
  "How should I answer 'tell me about yourself'?",
  "What's a good portfolio structure for design roles?",
];

export default function CareerCoach() {
  const [messages, setMessages] = useState([{ role: "assistant", content: "Hi! I'm your CareerPilot Coach. Ask me anything about resumes, interviews, salary negotiation, portfolios, or your job search strategy." }]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [session, setSession] = useState(null);
  const ref = useRef(null);

  useEffect(() => { ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  const send = async (text) => {
    const content = text ?? input;
    if (!content.trim()) return;
    setMessages((m) => [...m, { role: "user", content }]);
    setInput(""); setSending(true);
    try {
      const { data } = await api.post("/ai/coach", { message: content, session_id: session });
      setSession(data.session_id);
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch { toast.error("Coach unavailable"); }
    finally { setSending(false); }
  };

  return (
    <div className="space-y-4" data-testid="coach-page">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Coach</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">AI Career Coach</h1>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden flex flex-col h-[70vh]">
        <div ref={ref} className="flex-1 overflow-y-auto p-6 space-y-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
              {m.role !== "user" && <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0"><Bot className="w-4 h-4" /></div>}
              <div className={`${m.role === "user" ? "bg-foreground text-background rounded-2xl rounded-tr-sm" : "bg-transparent border-l-2 border-foreground/60 pl-4"} p-3 max-w-[80%] text-sm whitespace-pre-wrap`}>{m.content}</div>
              {m.role === "user" && <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center shrink-0"><User className="w-4 h-4" /></div>}
            </div>
          ))}
          {sending && <div className="text-xs text-muted-foreground flex items-center gap-2 pl-11"><Loader2 className="w-3 h-3 animate-spin" /> Thinking…</div>}
        </div>
        <div className="border-t border-border p-3">
          <div className="flex flex-wrap gap-2 mb-2">
            {SUGGESTIONS.map((s, i) => (
              <button key={i} data-testid={`coach-suggest-${i}`} onClick={() => send(s)} className="text-[11px] px-2.5 py-1 rounded-full border border-border hover:bg-secondary flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> {s}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input data-testid="coach-input" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Ask your coach…" className="flex-1 bg-background border border-input rounded-lg px-3 py-2 text-sm" />
            <button data-testid="coach-send-btn" onClick={() => send()} disabled={sending} className="glow-btn bg-foreground text-background rounded-lg px-3 py-2 text-sm flex items-center gap-1"><Send className="w-4 h-4" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
