import React, { useEffect, useState } from "react";
import { api } from "@/api/client";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, BarChart, Bar, CartesianGrid } from "recharts";
import { Briefcase, Trophy, XCircle, MessagesSquare, Target, Sparkles, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

function StatCard({ icon: Icon, label, value, hint, testId }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3" data-testid={testId}>
      <div className="flex items-center justify-between text-muted-foreground">
        <Icon className="w-4 h-4" />
        <span className="text-xs uppercase tracking-wider">{label}</span>
      </div>
      <div className="font-display text-3xl font-semibold tracking-tight">{value}</div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

function Card({ title, action, children, testId, className = "" }) {
  return (
    <div className={`rounded-xl border border-border bg-card p-5 ${className}`} data-testid={testId}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/dashboard/stats").then((r) => setData(r.data)).catch(() => setData({ kpis: { applied: 0, interviews: 0, offers: 0, rejections: 0, avg_match: 0 }, status_breakdown: [], weekly: [], over_time: [], match_scores: [], upcoming_interviews: [], recommendations: [] }));
  }, []);

  if (!data) return <div className="text-sm text-muted-foreground">Loading…</div>;
  const k = data.kpis;

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Overview</div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">Your job search — at a glance</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/resume" className="text-sm px-3 py-2 rounded-lg border border-border hover:bg-secondary" data-testid="quick-resume-btn">Analyze resume</Link>
          <Link to="/tracker" className="text-sm px-3 py-2 rounded-lg bg-foreground text-background glow-btn" data-testid="quick-add-job-btn">Add job</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={Briefcase} label="Applied" value={k.applied} testId="kpi-applied" />
        <StatCard icon={MessagesSquare} label="Interviews" value={k.interviews} testId="kpi-interviews" />
        <StatCard icon={Trophy} label="Offers" value={k.offers} testId="kpi-offers" />
        <StatCard icon={XCircle} label="Rejections" value={k.rejections} testId="kpi-rejections" />
        <StatCard icon={Target} label="Avg Match" value={`${k.avg_match}%`} testId="kpi-match" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Applications over time" testId="chart-over-time" className="lg:col-span-2">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.over_time}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 }} />
                <Line type="monotone" dataKey="total" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Status breakdown" testId="chart-status">
          {data.status_breakdown.length === 0 ? (
            <div className="text-sm text-muted-foreground py-10 text-center">No applications yet.</div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.status_breakdown} dataKey="value" nameKey="status" innerRadius={45} outerRadius={80} paddingAngle={3}>
                    {data.status_breakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card title="Weekly activity" testId="chart-weekly" className="lg:col-span-2">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="applications" fill="hsl(var(--chart-1))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Resume match scores" testId="chart-match">
          {data.match_scores.length === 0 ? (
            <div className="text-sm text-muted-foreground py-10 text-center">Run the analyzer to see scores.</div>
          ) : (
            <ul className="space-y-3">
              {data.match_scores.map((m, i) => (
                <li key={i}>
                  <div className="flex justify-between text-xs mb-1"><span className="truncate max-w-[70%]">{m.label}</span><span className="font-mono">{m.score}%</span></div>
                  <div className="h-2 rounded bg-secondary overflow-hidden">
                    <div className="h-full bg-foreground" style={{ width: `${m.score}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Upcoming interviews" testId="upcoming-interviews">
          {data.upcoming_interviews.length === 0 ? (
            <div className="text-sm text-muted-foreground py-6 text-center">Nothing scheduled. <Link to="/calendar" className="underline">Add one →</Link></div>
          ) : (
            <ul className="divide-y divide-border">
              {data.upcoming_interviews.map((e) => (
                <li key={e.event_id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">{e.title}</div>
                    <div className="text-xs text-muted-foreground">{e.company || "—"} · {e.date?.slice(0, 10)}</div>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full border border-border">interview</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="AI recommendations" testId="recommendations" action={<Sparkles className="w-4 h-4 text-muted-foreground" />}>
          <ul className="space-y-3">
            {data.recommendations.map((r) => (
              <li key={r.id} className="flex items-start gap-3 p-3 rounded-lg border border-border hover:border-foreground/30 transition-colors">
                <div className="mt-0.5"><ArrowUpRight className="w-4 h-4" /></div>
                <div>
                  <div className="text-sm font-medium">{r.title}</div>
                  <div className="text-xs text-muted-foreground">{r.description}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
