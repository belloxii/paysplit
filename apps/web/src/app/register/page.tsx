"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowRight } from "lucide-react";
import { PublicHeader } from "../../components/ui/public-header";
import { ApiError, registerAccount } from "../../lib/api";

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
      const resumed = result.message.toLowerCase().includes("has not been verified");
      router.replace(`/verify-email?sent=1&email=${encodeURIComponent(email.trim())}${resumed ? "&resumed=1" : ""}`);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to create your account right now.");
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
            <small>CREATE YOUR ACCOUNT</small>
            <h2>Get started with PaySplit</h2>
            <p>Create your account. We’ll email you a six-digit verification code and an alternative magic link. Use either one to verify your email.</p>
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
            <div className="authfoot">Already have an account? <Link href="/login">Sign in</Link></div>
          </div>
        </section>
      </div>
    </main>
  );
}
