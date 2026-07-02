import React, { useEffect, useMemo, useState } from "react";
import { api } from "@/api/client";
import { Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

const TYPES = [
  { id: "interview", label: "Interview", color: "bg-blue-500" },
  { id: "deadline", label: "Deadline", color: "bg-red-500" },
  { id: "follow_up", label: "Follow-up", color: "bg-emerald-500" },
  { id: "assessment", label: "Assessment", color: "bg-amber-500" },
];

function monthMatrix(year, month) {
  const first = new Date(year, month, 1);
  const startDay = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [ref, setRef] = useState(new Date());
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: "", type: "interview", date: "", company: "", notes: "" });

  const load = async () => { const { data } = await api.get("/events"); setEvents(data.events); };
  useEffect(() => { load(); }, []);

  const cells = useMemo(() => monthMatrix(ref.getFullYear(), ref.getMonth()), [ref]);
  const evByDate = useMemo(() => {
    const m = {};
    events.forEach((e) => { const k = (e.date || "").slice(0, 10); if (!m[k]) m[k] = []; m[k].push(e); });
    return m;
  }, [events]);

  const save = async () => {
    if (!draft.title || !draft.date) return toast.error("Title and date required");
    try { await api.post("/events", draft); setOpen(false); setDraft({ title: "", type: "interview", date: "", company: "", notes: "" }); load(); toast.success("Added"); } catch { toast.error("Failed"); }
  };
  const del = async (id) => { await api.delete(`/events/${id}`); load(); };

  const monthName = ref.toLocaleString("default", { month: "long", year: "numeric" });

  return (
    <div className="space-y-6" data-testid="calendar-page">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Schedule</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Application Calendar</h1>
        </div>
        <button data-testid="cal-add-btn" onClick={() => setOpen(true)} className="glow-btn bg-foreground text-background rounded-lg px-3 py-2 text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Add event</button>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="font-display text-lg font-semibold">{monthName}</div>
          <div className="flex gap-1">
            <button data-testid="cal-prev" onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))} className="p-1 rounded hover:bg-secondary"><ChevronLeft className="w-4 h-4" /></button>
            <button data-testid="cal-today" onClick={() => setRef(new Date())} className="text-xs px-2 py-1 rounded hover:bg-secondary">Today</button>
            <button data-testid="cal-next" onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))} className="p-1 rounded hover:bg-secondary"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 text-[11px] text-muted-foreground mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="px-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            const key = d ? d.toISOString().slice(0, 10) : `x-${i}`;
            const list = d ? (evByDate[key] || []) : [];
            const isToday = d && new Date().toDateString() === d.toDateString();
            return (
              <div key={i} className={`min-h-[92px] rounded-lg border border-border p-2 ${d ? "bg-background" : "bg-transparent border-transparent"}`}>
                {d && (
                  <>
                    <div className={`text-xs ${isToday ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{d.getDate()}</div>
                    <div className="mt-1 space-y-1">
                      {list.map((e) => {
                        const t = TYPES.find((x) => x.id === e.type) || TYPES[0];
                        return (
                          <div key={e.event_id} className="text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 border border-border" data-testid={`event-${e.event_id}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${t.color}`} /> <span className="truncate">{e.title}</span>
                            <button onClick={() => del(e.event_id)} className="ml-auto text-muted-foreground hover:text-red-500"><Trash2 className="w-2.5 h-2.5" /></button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-3 mt-4 text-xs text-muted-foreground">
          {TYPES.map((t) => (<span key={t.id} className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${t.color}`} /> {t.label}</span>))}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md bg-card border border-border rounded-xl p-5 space-y-3" onClick={(e) => e.stopPropagation()} data-testid="event-modal">
            <div className="font-display font-semibold">New event</div>
            <input data-testid="event-title" placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="w-full bg-background border border-input rounded-lg px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })} className="bg-background border border-input rounded-lg px-3 py-2 text-sm">
                {TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
              <input data-testid="event-date" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className="bg-background border border-input rounded-lg px-3 py-2 text-sm" />
            </div>
            <input placeholder="Company (optional)" value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} className="w-full bg-background border border-input rounded-lg px-3 py-2 text-sm" />
            <textarea rows={3} placeholder="Notes" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} className="w-full bg-background border border-input rounded-lg px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setOpen(false)} className="text-sm px-3 py-2 rounded-lg border border-border">Cancel</button>
              <button data-testid="event-save-btn" onClick={save} className="glow-btn text-sm px-4 py-2 rounded-lg bg-foreground text-background">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
