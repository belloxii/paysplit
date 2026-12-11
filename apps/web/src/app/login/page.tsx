"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Brand } from "../../components/ui/brand";
import { ApiError, loginAccount } from "../../lib/api";
import { saveAccessToken } from "../../lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await loginAccount({ email: email.trim(), password });
      saveAccessToken(result.accessToken);
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/dashboard";
      router.replace(nextPath);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to sign in right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth figma-auth">
      <header className="auth-header">
        <Link className="auth-header-brand" href="/"><Brand size="md" /></Link>
        <nav aria-label="Public navigation">
          <Link href="/#about">About PaySplit</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#contact">Contact</Link>
        </nav>
        <div className="auth-header-actions">
          <Link href="/login">Login</Link>
          <Link className="auth-header-cta" href="/register">Get started <ArrowRight size={14}/></Link>
        </div>
      </header>
      <div className="auth-layout">
      <aside className="authside">
        <Link className="brand" href="/"><Brand size="lg" tone="inverse" /></Link>
        <div className="authside-copy">
          <small>WELCOME BACK TO PAYSplit</small>
          <h1>Your payday.<br/><em>Your priorities.</em></h1>
          <p>Bring your income plan, savings destinations and beneficiary allocations together in one clear workspace.</p>
          <div className="auth-trust"><ShieldCheck size={18}/><span><b>Designed around control and clarity</b><small>Review your plan before any permitted financial action.</small></span></div>
        </div>
        <div className="authside-foot"><span>Plan your money. Make payday count.</span><span>Sandbox environment · No real money movement</span></div>
      </aside>
      <section className="authmain">
        <div className="authbox">
          <small>ACCOUNT ACCESS</small>
          <h2>Welcome back</h2>
          <p>Sign in to continue to your PaySplit workspace.</p>
          <form onSubmit={handleSubmit}>
            <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={event => setEmail(event.target.value)}/></label>
            <label>Password
              <span className="auth-password"><input type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={event => setPassword(event.target.value)}/><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-pressed={showPassword}>{showPassword ? "Hide" : "Show"}</button></span>
            </label>
            <div className="auth-forgot-row"><span>Use your registered email address</span><Link href="/forgot-password">Forgot password?</Link></div>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary full" disabled={loading}>{loading ? "Signing in…" : "Sign in"} <ArrowRight size={16}/></button>
          </form>
          <div className="authfoot">Don’t have an account? <Link href="/register">Create One</Link></div>
        </div>
      </section>
      </div>
    </main>
  );
}
