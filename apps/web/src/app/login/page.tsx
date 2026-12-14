"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight } from "lucide-react";
import { PublicHeader } from "../../components/ui/public-header";
import { ApiError, loginAccount } from "../../lib/api";
import { saveAccessToken } from "../../lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNeedsEmailVerification(false);
    setLoading(true);
    try {
      const result = await loginAccount({ email: email.trim(), password, rememberMe });
      saveAccessToken(result.accessToken, rememberMe);
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/dashboard";
      router.replace(nextPath);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to sign in right now.");
      setNeedsEmailVerification(cause instanceof ApiError && cause.status === 403);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="figma-auth">
      <PublicHeader />
      <div className="auth-layout">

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
            <div className="auth-forgot-row"><label className="remember-me"><input type="checkbox" checked={rememberMe} onChange={event=>setRememberMe(event.target.checked)}/> Remember me</label><Link href="/forgot-password">Forgot password?</Link></div>
            {error && <p className="error" role="alert">{error}</p>}
            {needsEmailVerification && <p className="hint">Haven’t received a link? <Link href={`/verify-email?email=${encodeURIComponent(email.trim())}`}>Resend verification email</Link>.</p>}
            <button className="primary full" disabled={loading}>{loading ? "Signing in…" : "Sign in"} <ArrowRight size={16}/></button>
          </form>
          <div className="authfoot">Don’t have an account? <Link href="/register">Create One</Link></div>
        </div>
      </section>
      </div>
    </main>
  );
}
