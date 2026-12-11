"use client";

import Link from "next/link";
import { Brand } from "../../components/ui/brand";
import { FormEvent, useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { ApiError, confirmEmailVerification, requestEmailVerification } from "../../lib/api";

export default function VerifyEmailPage() {
 const [token,setToken]=useState("");
 useEffect(()=>{setToken(new URLSearchParams(window.location.search).get("token")??"")},[]);
 const [email,setEmail]=useState(""); const [busy,setBusy]=useState(false); const [done,setDone]=useState(false); const [error,setError]=useState("");
 async function request(e:FormEvent<HTMLFormElement>){e.preventDefault();setError("");setBusy(true);try{await requestEmailVerification(email.trim());setDone(true)}catch(cause){setError(cause instanceof ApiError?cause.message:"Unable to send verification email.")}finally{setBusy(false)}}
 async function confirm(){setError("");setBusy(true);try{await confirmEmailVerification(token);setDone(true)}catch(cause){setError(cause instanceof ApiError?cause.message:"This verification link is invalid or expired.")}finally{setBusy(false)}}
 return <main className="auth figma-auth"><aside className="authside"><Link className="brand" href="/"><Brand size="lg" tone="inverse" /></Link><div className="authside-copy"><small>ACCOUNT SECURITY</small><h1>Confirm your<br/><em>email address.</em></h1><p>Use a one-time verification link to confirm the email address on your account.</p></div><div className="authside-foot">Sandbox environment · No real money movement</div></aside><section className="authmain"><div className="authbox"><small>EMAIL VERIFICATION</small><h2>{token?"Verify your email":"Send a verification link"}</h2><p>{token?"Confirm that you own the email address associated with this PaySplit account.":"Enter your account email and we will send a one-time verification link."}</p>{token?(done?<div className="feedback success-feedback" role="status">Your email address has been verified.</div>:<button className="primary full" disabled={busy} onClick={()=>void confirm()}>{busy?"Verifying…":"Verify email"} <ArrowRight size={16}/></button>):done?<div className="feedback success-feedback" role="status">If the account needs verification, a link has been sent. Check your inbox.</div>:<form onSubmit={request}><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><button className="primary full" disabled={busy}>{busy?"Sending…":"Send verification link"} <ArrowRight size={16}/></button></form>}{error&&<p className="error" role="alert">{error}</p>}<div className="authfoot"><Link href="/login">Back to sign in</Link></div></div></section></main>;
}