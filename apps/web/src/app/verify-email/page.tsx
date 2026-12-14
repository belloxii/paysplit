"use client";

import Link from "next/link";
import { Brand } from "../../components/ui/brand";
import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, MailCheck } from "lucide-react";
import { ApiError, confirmEmailVerification, requestEmailVerification } from "../../lib/api";

export default function VerifyEmailPage() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") ?? "");
    setEmail(params.get("email") ?? "");
    setSent(params.get("sent") === "1");
  }, []);

  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await requestEmailVerification(email.trim());
      setSent(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Unable to send the verification email.");
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (!token) return;
    setError("");
    setBusy(true);
    try {
      await confirmEmailVerification(token);
      setVerified(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "This verification link is invalid or expired.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth figma-auth">
      <aside className="authside">
        <Link className="brand" href="/"><Brand size="lg" tone="inverse" /></Link>
        <div className="authside-copy">
          <small>ACCOUNT SECURITY</small>
          <h1>Confirm your<br/><em>email address.</em></h1>
          <p>Verify your email to protect your PaySplit account and continue setting it up.</p>
        </div>
        <div className="authside-foot">Sandbox environment · No real money movement</div>
      </aside>
      <section className="authmain">
        <div className="authbox">
          <small>EMAIL VERIFICATION</small>
          {token ? (
            verified ? (
              <>
                <MailCheck size={34} aria-hidden="true"/>
                <h2>Email verified</h2>
                <p>Your email address is confirmed. Sign in to continue to your Basic Profile onboarding.</p>
                <Link className="primary full linkbutton" href="/login?next=%2Fonboarding%2Fprofile">Continue to sign in <ArrowRight size={16}/></Link>
              </>
            ) : (
              <>
                <h2>Verify your email</h2>
                <p>Confirm that you own the email address associated with this PaySplit account.</p>
                <button className="primary full" disabled={busy} onClick={() => void confirm()}>
                  {busy ? "Verifying…" : "Verify email"} <ArrowRight size={16}/>
                </button>
              </>
            )
          ) : (
            <>
              <h2>{sent ? "Check your inbox" : "Send a verification link"}</h2>
              {sent && <div className="feedback success-feedback" role="status">If this account needs verification, we’ve sent a one-time link. Check your inbox and spam folder.</div>}
              <p>{sent ? "Didn’t receive the email? You can request another link below." : "Enter the email address you used to create your PaySplit account."}</p>
              <form onSubmit={request}>
                <label>Email address<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com"/></label>
                <button className="primary full" disabled={busy || !email.trim()}>
                  {busy ? "Sending…" : sent ? "Resend verification link" : "Send verification link"} <ArrowRight size={16}/>
                </button>
              </form>
            </>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="authfoot"><Link href="/login">Back to sign in</Link></div>
        </div>
      </section>
    </main>
  );
}
