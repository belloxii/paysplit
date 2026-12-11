"use client";

import Link from "next/link";
import { Brand } from "../../components/ui/brand";
import { FormEvent, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ApiError, requestPasswordReset } from "../../lib/api";

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState(""); const [busy,setBusy]=useState(false);
  const [error,setError]=useState(""); const [sent,setSent]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    try { await requestPasswordReset(email.trim()); setSent(true); }
    catch(cause) { setError(cause instanceof ApiError ? cause.message : "Unable to request a reset link."); }
    finally { setBusy(false); }
  }
  return <main className="auth figma-auth"><aside className="authside"><Link className="brand" href="/"><Brand size="lg" tone="inverse" /></Link><div className="authside-copy"><small>ACCOUNT RECOVERY</small><h1>Get back to<br/><em>your payday plan.</em></h1><p>We will send a one-time password reset link if an account matches the email address.</p></div><div className="authside-foot">Sandbox environment · No real money movement</div></aside><section className="authmain"><div className="authbox"><small>RESET ACCESS</small><h2>Forgot password?</h2><p>Enter the email address linked to your PaySplit account.</p>{sent ? <div className="feedback success-feedback" role="status">If an account matches that address, a password reset email has been sent. Check your inbox and spam folder.</div> : <form onSubmit={submit}><label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>{error&&<p className="error" role="alert">{error}</p>}<button className="primary full" disabled={busy}>{busy?"Sending…":"Send reset link"} <ArrowRight size={16}/></button></form>}<div className="authfoot"><Link href="/login">Back to sign in</Link></div></div></section></main>;
}