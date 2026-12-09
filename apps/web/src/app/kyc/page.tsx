"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentKycSession, KycSession, startKycSession } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const DojahWidget = dynamic(() => import("dojah-kyc-sdk-react"), {
  ssr: false,
  loading: () => <p className="hint">Loading secure identity verification…</p>,
});
const terminal = (status: KycSession["status"]) => ["APPROVED","NEEDS_REVIEW","FAILED","ABANDONED"].includes(status);
const statusText: Record<KycSession["status"], string> = {
  IN_PROGRESS: "In progress", PENDING: "Pending review", APPROVED: "Verified",
  NEEDS_REVIEW: "Needs review", FAILED: "Failed", ABANDONED: "Abandoned",
};

export default function KycPage() {
  const router = useRouter();
  const [session, setSession] = useState<KycSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [widgetMessage, setWidgetMessage] = useState("");

  const loadSession = useCallback(async () => {
    setError("");
    try { setSession(await startKycSession()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Dojah verification is not configured."); }
    finally { setLoading(false); }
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
      } catch { /* Keep the current status visible; a later poll can recover. */ }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [sessionId, sessionStatus]);

  const onWidgetResponse = useCallback((event: string) => {
    if (event === "success") setWidgetMessage("The verification flow was submitted. Waiting for Dojah&apos;s signed server notification.");
    else if (event === "error") setWidgetMessage("The verification widget reported an error. You can retry the flow.");
    else if (event === "close") setWidgetMessage("The verification window was closed. Your server-side status will remain unchanged until Dojah confirms an outcome.");
  }, []);

  async function restart() {
    setBusy(true); setWidgetMessage(""); await loadSession(); setBusy(false);
  }

  return <WorkspaceShell>
    <PageHeading eyebrow="IDENTITY & COMPLIANCE" title="Identity verification" description="Complete identity checks with Dojah&apos;s hosted verification flow, including the configured NIN/BVN and liveness steps."/>
    <section className="card" style={{ maxWidth: 760, marginTop: 20 }}>
      <div className="sectiontitle"><h3>Dojah EasyOnboard</h3>{session && <span className={session.status === "APPROVED" ? "badge success" : "badge pending"}>{statusText[session.status]}</span>}</div>
      {loading ? <p className="hint">Preparing your secure verification session…</p> : error ? <><p className="error" role="alert">{error}</p><p className="hint">The backend requires the published Dojah widget ID, App ID and public key. No identity numbers are collected by this page.</p><button className="primary" disabled={busy} onClick={()=>void restart()}>Retry setup</button></> : session && terminal(session.status) ? <><h2>{statusText[session.status]}</h2><p className="hint">{session.status === "APPROVED" ? "Your verification was approved by the server after processing Dojah&apos;s signed webhook." : session.status === "NEEDS_REVIEW" ? "The flow completed, but one or more verification checks need manual review." : "This verification attempt did not complete successfully. You can start a new attempt."}</p><button className="secondary" disabled={busy} onClick={()=>void restart()}>Start another verification</button></> : session ? <><p>Follow Dojah&apos;s instructions to verify your identity. The widget collects identity data directly; PaySplit does not ask you to enter NIN or BVN in this form.</p><div className="infocard card"><b>Privacy and verification status</b><p>Widget callbacks are used only for on-screen feedback. PaySplit changes your account status only after validating Dojah&apos;s signed webhook and checking the returned verification results.</p></div><DojahWidget appID={session.appId} publicKey={session.publicKey} type="custom" config={{widget_id:session.widgetId}} referenceId={session.referenceId} metadata={{product:"PaySplit"}} response={onWidgetResponse}/><p className="hint">Reference: {session.referenceId}</p></> : null}
      {widgetMessage && <p className="feedback success-feedback" role="status">{widgetMessage}</p>}
    </section>
  </WorkspaceShell>;
}
