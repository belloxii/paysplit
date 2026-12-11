"use client";

import Link from "next/link";
import { Brand } from "../../components/ui/brand";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ApiError, confirmPasswordReset } from "../../lib/api";

export default function ResetPasswordPage() {
  const router=useRouter(); const [token,setToken]=useState("");
  useEffect(()=>{ setToken(new URLSearchParams(window.location.search).get("token")??""); },[]);
  const [password,setPassword]=useState(""); const [confirm,setConfirm]=useState("");
  const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    if(!token){setError("This reset link is missing its token. Request a new link.");return}
    if(password!==confirm){setError("The passwords do not match.");return}
    setBusy(true); try { await confirmPasswordReset(token,password); router.replace("/login?passwordReset=1"); }
    catch(cause){setError(cause instanceof ApiError?cause.message:"Unable to reset password.");}
    finally{setBusy(false)}
  }
  return <main className="auth figma-auth"><aside className="authside"><Link className="brand" href="/"><Brand size="lg" tone="inverse" /></Link><div className="authside-copy"><small>ACCOUNT RECOVERY</small><h1>Secure your<br/><em>account again.</em></h1><p>Choose a new password. Existing bearer-token sessions will be revoked when the reset succeeds.</p></div><div className="authside-foot">Sandbox environment · No real money movement</div></aside><section className="authmain"><div className="authbox"><small>NEW PASSWORD</small><h2>Reset password</h2><p>Use at least 12 characters and avoid reusing a banking password.</p><form onSubmit={submit}><label>New password<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>{error&&<p className="error" role="alert">{error}</p>}<button className="primary full" disabled={busy}>{busy?"Updating…":"Reset password"} <ArrowRight size={16}/></button></form><div className="authfoot"><Link href="/forgot-password">Request another link</Link></div></div></section></main>;
}