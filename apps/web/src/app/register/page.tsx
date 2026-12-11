"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Brand } from "../../components/ui/brand";
import { ApiError, registerAccount } from "../../lib/api";
import { saveAccessToken } from "../../lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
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
      const result = await registerAccount({ fullName: `${firstName.trim()} ${lastName.trim()}`.trim(), email: email.trim(), password });
      saveAccessToken(result.accessToken);
      router.replace("/onboarding/profile");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to create your account right now.");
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
          <small>MAKE EVERY PAYDAY COUNT</small>
          <h1>Give every<br/><em>naira a purpose.</em></h1>
          <p>Build a practical income plan. Organise savings wallets, set beneficiary destinations and choose how incoming funds are allocated.</p>
          <div className="auth-trust"><ShieldCheck size={18}/><span><b>Your plan stays in your hands</b><small>Financial actions remain subject to identity and server-side checks.</small></span></div>
        </div>
        <div className="authside-foot"><span>Plan your money. Make payday count.</span><span>Sandbox environment · No real money movement</span></div>
      </aside>
      <section className="authmain">
        <div className="authbox">
          <small>CREATE YOUR ACCOUNT</small>
          <h2>Get started with PaySplit</h2>
          <p>Enter your details to create your account.</p>
          <form onSubmit={handleSubmit}>
            <div className="tworow">
              <label>First name<input autoComplete="given-name" placeholder="First name" required maxLength={60} value={firstName} onChange={event => setFirstName(event.target.value)}/></label>
              <label>Last name<input autoComplete="family-name" placeholder="Last name" required maxLength={60} value={lastName} onChange={event => setLastName(event.target.value)}/></label>
            </div>
            <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={event => setEmail(event.target.value)}/></label>
            <label>Create password
              <span className="auth-password"><input type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="At least 12 characters" required minLength={12} maxLength={72} value={password} onChange={event => setPassword(event.target.value)}/><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-pressed={showPassword}>{showPassword ? "Hide" : "Show"}</button></span>
            </label>
            <small className="hint">Use at least 12 characters. Never reuse your banking password.</small>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary full" disabled={loading}>{loading ? "Creating account…" : "Create account"} <ArrowRight size={16}/></button>
          </form>
          <div className="authfoot">Already have an account? <Link href="/login">Sign in</Link><br/><small>Email verification is available from Profile & Settings after registration. Outbound SMTP must be configured to receive the verification link.</small></div>
        </div>
      </section>
      </div>
    </main>
  );
}
