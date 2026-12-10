"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ApiError, registerAccount } from "../../lib/api";
import { saveAccessToken } from "../../lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await registerAccount({ fullName, email, password });
      saveAccessToken(result.accessToken);
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to create your account right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <Link className="brand auth-brand" href="/"><span className="brand-icon">P</span> paysplit</Link>
        <p className="eyebrow">GET STARTED</p>
        <h1>Give every naira <em>a purpose.</em></h1>
        <p className="muted">Create an account to build your first income allocation plan.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="fullName">Full name</label>
          <input id="fullName" autoComplete="name" required maxLength={120} value={fullName} onChange={event => setFullName(event.target.value)} />
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="new-password" required minLength={12} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} />
          <small>Use at least 12 characters.</small>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary full" disabled={loading}>{loading ? "Creating account…" : "Create account"}</button>
        </form>
        <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
        <p className="auth-footnote">Demo environment · No real money movement</p>
      </section>
    </main>
  );
}
