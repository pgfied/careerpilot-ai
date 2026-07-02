import React, { useEffect, useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { api } from "@/api/client";
import { toast } from "sonner";
import { Plus, Trash2, X } from "lucide-react";

const COLUMNS = [
  { id: "saved", label: "Saved" },
  { id: "applied", label: "Applied" },
  { id: "assessment", label: "Assessment" },
  { id: "interview", label: "Interview" },
  { id: "offer", label: "Offer" },
  { id: "rejected", label: "Rejected" },
];

const PRIORITIES = ["low", "medium", "high"];

const emptyJob = { company: "", role: "", status: "saved", salary: "", location: "", notes: "", priority: "medium", tags: [], url: "", application_date: "", interview_date: "" };

export default function JobTracker() {
  const [jobs, setJobs] = useState([]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyJob);
  const [editingId, setEditingId] = useState(null);
  const [q, setQ] = useState("");

  const load = async () => {
    const { data } = await api.get("/jobs");
    setJobs(data.jobs);
  };
  useEffect(() => { load(); }, []);

  const filtered = jobs.filter((j) => (j.company + j.role + (j.tags || []).join(" ")).toLowerCase().includes(q.toLowerCase()));

  const onDragEnd = async (result) => {
    if (!result.destination) return;
    const jobId = result.draggableId;
    const newStatus = result.destination.droppableId;
    setJobs((jl) => jl.map((j) => (j.job_id === jobId ? { ...j, status: newStatus } : j)));
    try { await api.put(`/jobs/${jobId}`, { status: newStatus }); } catch { toast.error("Failed to update"); load(); }
  };

  const save = async () => {
    if (!draft.company || !draft.role) return toast.error("Company and role required");
    try {
      if (editingId) await api.put(`/jobs/${editingId}`, draft);
      else await api.post("/jobs", draft);
      setOpen(false); setDraft(emptyJob); setEditingId(null);
      load();
      toast.success("Saved");
    } catch { toast.error("Failed"); }
  };

  const del = async (id) => { await api.delete(`/jobs/${id}`); load(); };

  const edit = (j) => { setDraft({ ...emptyJob, ...j, tags: j.tags || [] }); setEditingId(j.job_id); setOpen(true); };

  return (
    <div className="space-y-6" data-testid="tracker-page">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Pipeline</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Job Tracker</h1>
        </div>
        <div className="flex gap-2">
          <input data-testid="tracker-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search jobs…" className="bg-background border border-input rounded-lg px-3 py-2 text-sm w-52" />
          <button data-testid="add-job-btn" onClick={() => { setDraft(emptyJob); setEditingId(null); setOpen(true); }} className="glow-btn bg-foreground text-background rounded-lg px-3 py-2 text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> Add job</button>
        </div>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex overflow-x-auto gap-4 pb-4 snap-x">
          {COLUMNS.map((col) => {
            const items = filtered.filter((j) => j.status === col.id);
            return (
              <Droppable droppableId={col.id} key={col.id}>
                {(provided) => (
                  <div className="flex-none w-72 rounded-xl border border-border bg-card/40 p-3" ref={provided.innerRef} {...provided.droppableProps} data-testid={`col-${col.id}`}>
                    <div className="flex items-center justify-between mb-3 px-1">
                      <div className="text-sm font-medium">{col.label}</div>
                      <span className="text-xs text-muted-foreground">{items.length}</span>
                    </div>
                    <div className="space-y-2 min-h-[100px]">
                      {items.map((j, i) => (
                        <Draggable draggableId={j.job_id} index={i} key={j.job_id}>
                          {(prov) => (
                            <div ref={prov.innerRef} {...prov.draggableProps} {...prov.dragHandleProps} onClick={() => edit(j)} className="bg-card border border-border rounded-lg p-3 hover:border-foreground/30 transition-colors cursor-pointer" data-testid={`job-card-${j.job_id}`}>
                              <div className="flex justify-between items-start">
                                <div className="font-medium text-sm">{j.company}</div>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded ${j.priority === "high" ? "bg-red-500/10 text-red-500" : j.priority === "low" ? "bg-secondary text-muted-foreground" : "bg-amber-500/10 text-amber-500"}`}>{j.priority}</span>
                              </div>
                              <div className="text-xs text-muted-foreground mt-0.5">{j.role}</div>
                              <div className="text-[11px] text-muted-foreground mt-1">{[j.location, j.salary].filter(Boolean).join(" · ")}</div>
                              {(j.tags || []).length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {j.tags.slice(0, 4).map((t, i) => <span key={i} className="text-[10px] px-1.5 py-0.5 rounded-full border border-border">{t}</span>)}
                                </div>
                              )}
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-lg bg-card border border-border rounded-xl p-5 space-y-3" onClick={(e) => e.stopPropagation()} data-testid="job-modal">
            <div className="flex items-center justify-between">
              <div className="font-display font-semibold">{editingId ? "Edit job" : "New job"}</div>
              <div className="flex items-center gap-2">
                {editingId && <button onClick={() => { del(editingId); setOpen(false); }} className="text-xs text-red-500 flex items-center gap-1" data-testid="delete-job-btn"><Trash2 className="w-3 h-3" /> Delete</button>}
                <button onClick={() => setOpen(false)}><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Company"><input data-testid="job-company" className="input" value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} /></Field>
              <Field label="Role"><input data-testid="job-role" className="input" value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} /></Field>
              <Field label="Status"><select className="input" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>{COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
              <Field label="Priority"><select className="input" value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value })}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></Field>
              <Field label="Salary"><input className="input" value={draft.salary} onChange={(e) => setDraft({ ...draft, salary: e.target.value })} /></Field>
              <Field label="Location"><input className="input" value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></Field>
              <Field label="Application date"><input type="date" className="input" value={draft.application_date || ""} onChange={(e) => setDraft({ ...draft, application_date: e.target.value })} /></Field>
              <Field label="Interview date"><input type="date" className="input" value={draft.interview_date || ""} onChange={(e) => setDraft({ ...draft, interview_date: e.target.value })} /></Field>
              <Field label="Tags (comma separated)" full><input className="input" value={(draft.tags || []).join(", ")} onChange={(e) => setDraft({ ...draft, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} /></Field>
              <Field label="Notes" full><textarea rows={3} className="input" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setOpen(false)} className="text-sm px-3 py-2 rounded-lg border border-border">Cancel</button>
              <button data-testid="job-save-btn" onClick={save} className="glow-btn text-sm px-4 py-2 rounded-lg bg-foreground text-background">Save</button>
            </div>
          </div>
        </div>
      )}
      <style>{`.input{width:100%;background:hsl(var(--background));border:1px solid hsl(var(--input));border-radius:.5rem;padding:.5rem .75rem;font-size:.875rem;outline:none}`}</style>
    </div>
  );
}

function Field({ label, children, full }) {
  return (
    <div className={full ? "col-span-2" : ""}>
      <label className="text-xs text-muted-foreground">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
