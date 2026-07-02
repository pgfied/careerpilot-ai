import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import { Bell, Calendar, FileText, MessageSquare } from "lucide-react";

const ICONS = {
  interview: Calendar,
  follow_up: MessageSquare,
  resume: FileText,
  tip: Bell,
};

export default function Notifications() {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get("/notifications").then((r) => setItems(r.data.notifications)); }, []);

  return (
    <div className="space-y-6" data-testid="notifications-page">
      <div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Alerts</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Notifications</h1>
      </div>

      <div className="rounded-xl border border-border bg-card divide-y divide-border">
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">You're all caught up.</div>
        ) : items.map((n) => {
          const Icon = ICONS[n.type] || Bell;
          return (
            <div key={n.id} className="p-4 flex items-start gap-3" data-testid={`notification-${n.type}`}>
              <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></div>
              <div className="flex-1">
                <div className="text-sm font-medium">{n.title}</div>
                <div className="text-xs text-muted-foreground">{n.description}</div>
              </div>
              <div className="text-[11px] text-muted-foreground">{(n.date || "").slice(0, 10)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
