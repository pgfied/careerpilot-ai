import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, FileText, Mail, MessageSquareText, Kanban, Building2, Calendar, Sparkles, Bell, UserRound, Settings as SettingsIcon, LogOut, Moon, Sun, PlaneTakeoff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

const items = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, id: "dashboard" },
  { to: "/resume", label: "Resume Analyzer", icon: FileText, id: "resume" },
  { to: "/cover-letter", label: "Cover Letter", icon: Mail, id: "cover-letter" },
  { to: "/interview", label: "Interview Prep", icon: MessageSquareText, id: "interview" },
  { to: "/tracker", label: "Job Tracker", icon: Kanban, id: "tracker" },
  { to: "/research", label: "Company Research", icon: Building2, id: "research" },
  { to: "/calendar", label: "Calendar", icon: Calendar, id: "calendar" },
  { to: "/coach", label: "AI Career Coach", icon: Sparkles, id: "coach" },
  { to: "/notifications", label: "Notifications", icon: Bell, id: "notifications" },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const location = useLocation();

  return (
    <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 border-r border-border bg-card/50 backdrop-blur-xl z-40" data-testid="sidebar">
      <div className="px-6 py-5 border-b border-border flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-foreground text-background flex items-center justify-center">
          <PlaneTakeoff className="w-4 h-4" />
        </div>
        <div className="font-display text-lg font-semibold tracking-tight">CareerPilot</div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((it) => {
          const active = location.pathname.startsWith(it.to);
          const Icon = it.icon;
          return (
            <NavLink
              key={it.to}
              to={it.to}
              data-testid={`nav-${it.id}`}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${active ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"}`}
            >
              <Icon className="w-4 h-4" />
              <span>{it.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-border p-3 space-y-1">
        <NavLink to="/profile" data-testid="nav-profile" className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${isActive ? "bg-secondary" : "hover:bg-secondary/60 text-muted-foreground hover:text-foreground"}`}>
          <UserRound className="w-4 h-4" /> Profile
        </NavLink>
        <NavLink to="/settings" data-testid="nav-settings" className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-lg text-sm ${isActive ? "bg-secondary" : "hover:bg-secondary/60 text-muted-foreground hover:text-foreground"}`}>
          <SettingsIcon className="w-4 h-4" /> Settings
        </NavLink>
        <button data-testid="theme-toggle" onClick={toggle} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60">
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />} {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        <button data-testid="logout-btn" onClick={logout} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60">
          <LogOut className="w-4 h-4" /> Sign out
        </button>
        {user && (
          <div className="flex items-center gap-3 px-3 py-2 mt-2 rounded-lg border border-border">
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-semibold">
              {(user.name || "?").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm truncate">{user.name}</div>
              <div className="text-xs text-muted-foreground truncate">{user.email}</div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
