import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import { toast } from "sonner";
import { Loader2, PlaneTakeoff } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/forgot", { email });
      setSent(true);
      toast.success("Reset instructions sent (demo)");
    } catch { toast.error("Something went wrong"); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm" data-testid="forgot-form">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-lg bg-foreground text-background flex items-center justify-center"><PlaneTakeoff className="w-4 h-4" /></div>
          <span className="font-display font-semibold text-lg">CareerPilot AI</span>
        </div>
        <h2 className="font-display text-3xl font-semibold">Reset password</h2>
        <p className="text-sm text-muted-foreground mt-1">Enter your email and we'll send you a link.</p>
        {sent ? (
          <div className="mt-6 border border-border rounded-lg p-4 text-sm" data-testid="forgot-success">
            If an account exists for <span className="font-mono">{email}</span>, a reset link has been sent.
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-3">
            <input data-testid="forgot-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-background border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring" placeholder="you@example.com" />
            <button data-testid="forgot-submit-btn" disabled={loading} className="glow-btn w-full bg-foreground text-background rounded-lg py-2.5 text-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />} Send reset link
            </button>
          </form>
        )}
        <p className="mt-6 text-sm text-muted-foreground text-center">
          <Link to="/login" className="text-foreground underline underline-offset-4">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
