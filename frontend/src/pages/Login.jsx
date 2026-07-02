import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { PlaneTakeoff, Loader2 } from "lucide-react";
import { toast } from "sonner";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
function googleLogin() {
  const redirectUrl = window.location.origin + "/dashboard";
  window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Login failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 border-r border-border grid-bg relative overflow-hidden">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-foreground text-background flex items-center justify-center">
            <PlaneTakeoff className="w-4 h-4" />
          </div>
          <span className="font-display font-semibold text-lg">CareerPilot AI</span>
        </div>
        <div className="relative z-10 max-w-md">
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">Your job search copilot</div>
          <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-tight tracking-tight">
            One dashboard for every stage of your job hunt.
          </h1>
          <p className="mt-4 text-muted-foreground">Resume analysis, cover letters, interview prep, tracker, and a coach that never sleeps.</p>
        </div>
        <div className="text-xs text-muted-foreground">© {new Date().getFullYear()} CareerPilot. All rights reserved.</div>
      </div>

      <div className="flex items-center justify-center p-6 lg:p-10">
        <div className="w-full max-w-sm">
          <h2 className="font-display text-3xl font-semibold tracking-tight">Sign in</h2>
          <p className="text-sm text-muted-foreground mt-1">Welcome back — let's move your search forward.</p>

          <button
            data-testid="google-login-btn"
            onClick={googleLogin}
            className="mt-6 w-full flex items-center justify-center gap-3 border border-border rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-secondary transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.5-5.9 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.5 6.3 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C34.5 6.3 29.5 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.3 0 10.1-2 13.7-5.3l-6.3-5.2c-2 1.4-4.6 2.3-7.4 2.3-5.3 0-9.8-3.6-11.4-8.4l-6.5 5c3.3 6.4 10 10.6 17.9 10.6z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6.3 5.2C41.4 36.6 44 30.9 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg>
            Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={onSubmit} className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground">Email</label>
              <input data-testid="login-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring" placeholder="you@example.com" />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs text-muted-foreground">Password</label>
                <Link to="/forgot" className="text-xs text-muted-foreground hover:text-foreground">Forgot?</Link>
              </div>
              <input data-testid="login-password" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring" placeholder="••••••••" />
            </div>
            <button data-testid="login-submit-btn" disabled={loading} className="glow-btn w-full bg-foreground text-background rounded-lg py-2.5 text-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />} Sign in
            </button>
          </form>
          <p className="mt-6 text-sm text-muted-foreground text-center">
            No account? <Link to="/signup" className="text-foreground underline underline-offset-4" data-testid="link-signup">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
