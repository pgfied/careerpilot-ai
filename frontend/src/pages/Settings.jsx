import React, { useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/api/client";
import { toast } from "sonner";
import { Download, Trash2, Moon, Sun } from "lucide-react";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { logout } = useAuth();
  const [notifs, setNotifs] = useState({ email: true, interview_reminders: true, follow_ups: true });
  const [aiTemp, setAiTemp] = useState("balanced");

  const exportData = async () => {
    const { data } = await api.get("/user/export");
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "careerpilot-export.json"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported");
  };

  const deleteAccount = async () => {
    if (!window.confirm("Delete your account? This cannot be undone.")) return;
    try { await api.delete("/user/account"); toast.success("Account deleted"); await logout(); window.location.href = "/login"; } catch { toast.error("Failed"); }
  };

  return (
    <div className="space-y-6" data-testid="settings-page">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Preferences</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Settings</h1>
      </div>

      <Section title="Theme">
        <div className="flex gap-2">
          <button data-testid="theme-dark-btn" onClick={() => setTheme("dark")} className={`text-sm px-3 py-2 rounded-lg border flex items-center gap-2 ${theme === "dark" ? "bg-foreground text-background border-foreground" : "border-border"}`}><Moon className="w-4 h-4" /> Dark</button>
          <button data-testid="theme-light-btn" onClick={() => setTheme("light")} className={`text-sm px-3 py-2 rounded-lg border flex items-center gap-2 ${theme === "light" ? "bg-foreground text-background border-foreground" : "border-border"}`}><Sun className="w-4 h-4" /> Light</button>
        </div>
      </Section>

      <Section title="Notification preferences">
        <Toggle label="Email digests" checked={notifs.email} onChange={(v) => setNotifs({ ...notifs, email: v })} />
        <Toggle label="Interview reminders" checked={notifs.interview_reminders} onChange={(v) => setNotifs({ ...notifs, interview_reminders: v })} />
        <Toggle label="Follow-up nudges" checked={notifs.follow_ups} onChange={(v) => setNotifs({ ...notifs, follow_ups: v })} />
      </Section>

      <Section title="AI settings">
        <div className="flex gap-2">
          {["concise", "balanced", "detailed"].map((t) => (
            <button key={t} onClick={() => setAiTemp(t)} className={`text-sm px-3 py-1.5 rounded-full border capitalize ${aiTemp === t ? "bg-foreground text-background border-foreground" : "border-border"}`}>{t}</button>
          ))}
        </div>
      </Section>

      <Section title="Data">
        <div className="flex flex-wrap gap-2">
          <button data-testid="export-btn" onClick={exportData} className="text-sm px-3 py-2 rounded-lg border border-border hover:bg-secondary flex items-center gap-2"><Download className="w-4 h-4" /> Export all data</button>
          <button data-testid="delete-account-btn" onClick={deleteAccount} className="text-sm px-3 py-2 rounded-lg border border-red-500/40 text-red-500 hover:bg-red-500/10 flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete account</button>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }) { return (<div className="rounded-xl border border-border bg-card p-5 space-y-3"><div className="font-display font-semibold">{title}</div>{children}</div>); }

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between text-sm py-1">
      <span>{label}</span>
      <button onClick={() => onChange(!checked)} className={`w-10 h-5 rounded-full transition-colors ${checked ? "bg-foreground" : "bg-secondary"} relative`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-background transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
    </label>
  );
}
