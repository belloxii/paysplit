"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Fingerprint, IdCard, ShieldCheck } from "lucide-react";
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

  const loadSession = useCallback(async (forceNew = false) => {
    setError("");
    try {
      if (!forceNew) {
        try {
          setSession(await getCurrentKycSession());
          return;
        } catch (cause) {
          if (!(cause instanceof ApiError && cause.status === 404)) throw cause;
        }
      }
      setSession(await startKycSession());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Dojah verification is not configured.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    void loadSession();
  }, [loadSession, router]);

  const sessionId = session?.id;
  const sessionStatus = session?.status;

  useEffect(() => {
    if (!sessionId || !sessionStatus || terminal(sessionStatus)) return;
    const timer = window.setInterval(async () => {
      try {
        const latest = await getCurrentKycSession();
        setSession(current => current && current.status !== latest.status ? latest : current);
      } catch {
        // Keep the last server-confirmed state visible; a later poll can recover.
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [sessionId, sessionStatus]);

  const onWidgetResponse = useCallback((event: string) => {
    if (event === "success") setWidgetMessage("The verification flow was submitted. Waiting for Dojah’s signed server notification.");
    else if (event === "error") setWidgetMessage("The verification widget reported an error. You can retry the flow.");
    else if (event === "close") setWidgetMessage("The verification window was closed. Your server-side status remains unchanged until Dojah confirms an outcome.");
  }, []);

  async function restart() {
    setBusy(true);
    setWidgetMessage("");
    await loadSession(true);
    setBusy(false);
  }

  const approved = session?.status === "APPROVED";
  const steps = [
    { title: "Profile Basics", description: "Your basic account profile is ready.", icon: CheckCircle2, done: true, active: false },
    { title: "Identity Verification", description: "Verify your identity using the provider’s secure BVN/NIN flow.", icon: IdCard, done: approved, active: !approved },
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
          <div className="sectiontitle"><div><h3>Dojah EasyOnboard</h3><p className="hint">Secure identity verification session</p></div><Link className="onboarding-step-action" href="/dashboard">Skip step <ArrowRight size={15}/></Link></div>
          {session && <p className="hint">Verification status: <b>{statusText[session.status]}</b></p>}
          {loading ? <div className="empty">Preparing your secure verification session…</div> : error ? <>
            <p className="error" role="alert">{error}</p>
            <p className="hint">The backend must provide the published Dojah widget ID, App ID and public key. No identity numbers are collected by this page.</p>
            <button className="primary" disabled={busy} onClick={() => void restart()}>Retry setup</button>
          </> : session && terminal(session.status) ? <>
            <div className={approved ? "kyc-result approved" : "kyc-result"}>{approved ? <CheckCircle2 size={28}/> : <ShieldCheck size={28}/>}<h2>{statusText[session.status]}</h2><p>{approved ? "Your verification was approved by the server after processing Dojah’s signed webhook." : session.status === "NEEDS_REVIEW" ? "The flow completed, but one or more checks need manual review." : "This verification attempt did not complete successfully. You can start a new attempt."}</p></div>
            {session.status !== "APPROVED" && <button className="secondary" disabled={busy} onClick={() => void restart()}>Start another verification</button>}
          </> : session ? <>
            <p className="hint">Complete the provider instructions below. Closing the widget does not approve or reject your account.</p>
            <div className="dojah-widget-frame"><DojahWidget appID={session.appId} publicKey={session.publicKey} type="custom" config={{ widget_id: session.widgetId }} referenceId={session.referenceId} metadata={{ product: "PaySplit" }} response={onWidgetResponse}/></div>
            <p className="hint">Verification reference: {session.referenceId}</p>
          </> : null}
          {widgetMessage && <p className="feedback success-feedback" role="status">{widgetMessage}</p>}
        </section>
      </div>
      <p className="hint" style={{ marginTop: 14 }}>Beneficiary creation and other restricted financial actions remain subject to the backend’s approved KYC status. A successful widget callback is not proof of verification.</p>
    </WorkspaceShell>
  );
}
