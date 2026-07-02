import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { PlaneTakeoff, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signup(name, email, password);
      toast.success("Welcome to CareerPilot!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Signup failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-lg bg-foreground text-background flex items-center justify-center"><PlaneTakeoff className="w-4 h-4" /></div>
          <span className="font-display font-semibold text-lg">CareerPilot AI</span>
        </div>
        <h2 className="font-display text-3xl font-semibold">Create your account</h2>
        <p className="text-sm text-muted-foreground mt-1">Track applications, tailor resumes, and prep with AI.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground">Full name</label>
            <input data-testid="signup-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Jane Doe" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Email</label>
            <input data-testid="signup-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring" placeholder="you@example.com" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Password</label>
            <input data-testid="signup-password" required minLength={6} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full bg-background border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring" placeholder="At least 6 characters" />
          </div>
          <button data-testid="signup-submit-btn" disabled={loading} className="glow-btn w-full bg-foreground text-background rounded-lg py-2.5 text-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />} Create account
          </button>
        </form>
        <p className="mt-6 text-sm text-muted-foreground text-center">
          Already registered? <Link to="/login" className="text-foreground underline underline-offset-4">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
