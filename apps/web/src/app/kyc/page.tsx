"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Fingerprint, IdCard, ShieldCheck } from "lucide-react";
import { ApiError, getCurrentKycSession, KycSession, startKycSession } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const DojahWidget = dynamic(() => import("dojah-kyc-sdk-react"), {
  ssr: false,
  loading: () => <p className="hint">Loading secure identity verification…</p>,
});
const terminal = (status: KycSession["status"]) => ["APPROVED", "NEEDS_REVIEW", "FAILED", "ABANDONED"].includes(status);
const statusText: Record<KycSession["status"], string> = {
  IN_PROGRESS: "In progress",
  PENDING: "Pending review",
  APPROVED: "Verified",
  NEEDS_REVIEW: "Needs review",
  FAILED: "Failed",
  ABANDONED: "Abandoned",
};

export default function KycPage() {
  const router = useRouter();
  const [session, setSession] = useState<KycSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [widgetMessage, setWidgetMessage] = useState("");

  const loadExistingSession = useCallback(async () => {
    setError("");
    try {
      setSession(await getCurrentKycSession());
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        // A missing session is a legitimate, skippable onboarding state.
        // Do not create a provider session until the user explicitly starts verification.
        setSession(null);
      } else if (cause instanceof ApiError && cause.status === 401) {
        // A protected API response does not prove the whole browser session should be
        // destroyed. Keep the token so the user can inspect/retry without being bounced.
        setError("Your verification status could not be loaded because the API rejected this request (401). You have not been signed out. Please retry, and contact support if the problem continues.");
      } else {
        setError(cause instanceof Error ? cause.message : "Unable to load your verification status.");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    void loadExistingSession();
  }, [loadExistingSession, router]);

  const sessionId = session?.id;
  const sessionStatus = session?.status;

  useEffect(() => {
    if (!sessionId || !sessionStatus || terminal(sessionStatus)) return;
    const timer = window.setInterval(async () => {
      try {
        const latest = await getCurrentKycSession();
        setSession(current => current && current.status !== latest.status ? latest : current);
      } catch {
        // Retain the last server-confirmed status; the next poll can recover.
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [sessionId, sessionStatus]);

  const onWidgetResponse = useCallback((event: string) => {
    if (event === "success") setWidgetMessage("The verification flow was submitted. Waiting for Dojah’s signed server notification.");
    else if (event === "error") setWidgetMessage("The verification widget reported an error. You can retry the flow.");
    else if (event === "close") setWidgetMessage("The verification window was closed. Your server-side status remains unchanged until Dojah confirms an outcome.");
  }, []);

  async function startVerification(newAttempt = false) {
    setBusy(true);
    setError("");
    setWidgetMessage("");
    try {
      if (!newAttempt && session) return;
      setSession(await startKycSession());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Dojah verification could not be started.");
    } finally {
      setBusy(false);
    }
  }

  const approved = session?.status === "APPROVED";
  const steps = [
    { title: "Profile Basics", description: "Your basic account profile is ready.", icon: CheckCircle2, done: true, active: false },
    { title: "Identity Verification", description: "Verify your identity using the provider’s secure BVN/NIN flow.", icon: IdCard, done: approved, active: Boolean(session && !approved) },
    { title: "Biometrics Liveness", description: "Complete the selfie and liveness prompts in the same secure Dojah session.", icon: Fingerprint, done: approved, active: false },
  ];

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="IDENTITY & COMPLIANCE" title="Verify your identity" description="Complete the secure identity and liveness checks required to unlock restricted financial actions."/>
      <div className="kyc-screen-grid" style={{ marginTop: 20 }}>
        <section className="card kyc-steps-card">
          <div className="sectiontitle"><div><h3>Verification steps</h3><p className="hint">Dojah handles identity and liveness in one secure provider flow.</p></div>{session && <span className={approved ? "badge success" : "badge pending"}>{statusText[session.status]}</span>}</div>
          {steps.map((step, index) => {
            const Icon = step.icon;
            return <article className={step.done ? "kyc-step complete" : step.active ? "kyc-step active" : "kyc-step"} key={step.title}>
              <span>{step.done ? <CheckCircle2 size={19}/> : <Icon size={19}/>}</span>
              <div><small>STEP {index + 1}</small><b>{step.title}</b><p>{step.description}</p></div>
            </article>;
          })}
          <div className="kyc-privacy-note"><ShieldCheck size={17}/><p><b>Your information is handled securely.</b> Identity documents and liveness capture are collected by Dojah. PaySplit does not ask you to type NIN or BVN into this page.</p></div>
        </section>
        <section className="card kyc-widget-card">
          <div className="onboarding-wizard-actions"><Link href="/onboarding/profile"><ArrowLeft size={15}/>Previous</Link><Link href="/onboarding">Skip step <ArrowRight size={15}/></Link></div>
          <div className="sectiontitle"><div><h3>Dojah EasyOnboard</h3><p className="hint">Secure identity verification session</p></div></div>
          {session && <p className="hint">Verification status: <b>{statusText[session.status]}</b></p>}
          {loading ? <div className="empty">Checking your saved verification status…</div> : error ? <>
            <p className="error" role="alert">{error}</p>
            <button className="secondary" disabled={busy} onClick={() => void loadExistingSession()}>Retry status check</button>
          </> : !session ? <>
            <div className="empty"><ShieldCheck size={24}/><div><b>Identity verification has not been started</b><p>You can complete this step now or skip it and return later. Beneficiary creation and payouts remain restricted until verification is approved.</p></div></div>
            <button className="primary" disabled={busy} onClick={() => void startVerification()}>{busy ? "Preparing secure session…" : "Start identity verification"} <ArrowRight size={16}/></button>
          </> : terminal(session.status) ? <>
            <div className={approved ? "kyc-result approved" : "kyc-result"}>{approved ? <CheckCircle2 size={28}/> : <ShieldCheck size={28}/>}<h2>{statusText[session.status]}</h2><p>{approved ? "Your verification was approved by the server after processing Dojah’s signed webhook." : session.status === "NEEDS_REVIEW" ? "The flow completed, but one or more checks need manual review." : "This verification attempt did not complete successfully. You can start a new attempt."}</p></div>
            {session.status !== "APPROVED" && <button className="secondary" disabled={busy} onClick={() => void startVerification(true)}>{busy ? "Preparing…" : "Start another verification"}</button>}
          </> : <>
            <p className="hint">Complete the provider instructions below. Closing the widget does not approve or reject your account.</p>
            <div className="dojah-widget-frame"><DojahWidget appID={session.appId} publicKey={session.publicKey} type="custom" config={{ widget_id: session.widgetId }} referenceId={session.referenceId} metadata={{ product: "PaySplit" }} response={onWidgetResponse}/></div>
            <p className="hint">Verification reference: {session.referenceId}</p>
          </>}
          {widgetMessage && <p className="feedback success-feedback" role="status">{widgetMessage}</p>}
        </section>
      </div>
      <p className="hint" style={{ marginTop: 14 }}>A widget callback is not proof of verification. Only the backend’s approved status, received through Dojah’s signed webhook, unlocks restricted financial actions.</p>
    </WorkspaceShell>
  );
}
