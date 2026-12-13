"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Fingerprint, IdCard, ShieldCheck } from "lucide-react";
import { ApiError, getCurrentKycSession, KycSession, startKycSession } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";
import { clearKycPrefill, takeKycPrefill } from "../../lib/kyc-prefill";
import { clearKycPrefill, takeKycPrefill } from "../../lib/kyc-prefill";
import { DojahWidget } from "../../components/kyc/dojah-widget";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const terminal = (status: KycSession["status"]) => ["APPROVED", "REJECTED", "FAILED", "ABANDONED"].includes(status);
const awaitingDecision = (status: KycSession["status"]) => ["IN_PROGRESS", "PENDING", "NEEDS_REVIEW"].includes(status);
const statusText: Record<KycSession["status"], string> = {
  IN_PROGRESS: "In progress",
  PENDING: "In review",
  APPROVED: "Passed",
  REJECTED: "Not approved",
  NEEDS_REVIEW: "Needs manual review",
  FAILED: "Failed",
  ABANDONED: "Failed",
};

export default function KycPage() {
  const router = useRouter();
  const [session, setSession] = useState<KycSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [verificationStarted, setVerificationStarted] = useState(false);
  const [widgetCanResume, setWidgetCanResume] = useState(false);
  const [error, setError] = useState("");
  const [widgetMessage, setWidgetMessage] = useState("");
  const [identityType, setIdentityType] = useState<"NIN" | "BVN">("NIN");
  const [identityNumber, setIdentityNumber] = useState("");
  const [identityConsent, setIdentityConsent] = useState(false);

  const loadExistingSession = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    setError("");
    try {
      const existingSession = await getCurrentKycSession();
      setSession(existingSession);
      const prefill = takeKycPrefill();
      if (prefill) {
        setIdentityType(prefill.identityType);
        setIdentityNumber(prefill.identityNumber);
        setVerificationStarted(existingSession.status !== "APPROVED" && !terminal(existingSession.status));
      } else if (existingSession.identityType) {
        setIdentityType(existingSession.identityType);
      }
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        // A missing session is a legitimate, skippable onboarding state.
        // Do not create a provider session until the user explicitly starts verification.
        setSession(null);
      } else if (cause instanceof ApiError && cause.status === 401) {
        setError("Your verification status could not be loaded because the API rejected this request (401). You have not been signed out. Please retry, and contact support if the problem continues.");
      } else {
        setError(cause instanceof Error ? cause.message : "Unable to load your verification status.");
      }
    } finally {
      setLoading(false);
      if (manual) setRefreshing(false);
    }
  }, []);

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
        if (latest.identityType) setIdentityType(latest.identityType);
      } catch {
        // Retain the last server-confirmed status; the next poll can recover.
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [sessionId, sessionStatus]);

  const onWidgetResponse = useCallback((event: string, data?: unknown) => {
    if (event === "success") {
      clearKycPrefill();
      setIdentityNumber("");
      setWidgetMessage("Your verification was submitted. We are waiting for Dojah’s server confirmation. Refresh below to check for an update.");
      setVerificationStarted(false);
      setWidgetCanResume(false);
    }
    else if (event === "error") {
      const sensitiveKey = /(^|_)(bvn|nin|token|secret|authorization|password|selfie|image|photo|document|face|signature|phone|email|address|dob|date_of_birth)(_|$)/i;
      const redact = (value: unknown, depth = 0): unknown => {
        if (depth > 5) return "[nested response omitted]";
        if (Array.isArray(value)) return value.slice(0, 20).map(item => redact(item, depth + 1));
        if (value && typeof value === "object") {
          return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [
            key,
            sensitiveKey.test(key) ? "[redacted]" : redact(item, depth + 1),
          ]));
        }
        if (typeof value === "string") return value.length > 500 ? `${value.slice(0, 500)}…` : value;
        return value;
      };

      let details = "";
      if (data instanceof Error) {
        details = data.message;
      } else if (typeof data === "string") {
        details = data;
      } else if (data !== undefined && data !== null) {
        try {
          details = JSON.stringify(redact(data), null, 2);
        } catch {
          details = String(data);
        }
      }
      details = details?.trim().slice(0, 1500) ?? "";
      setWidgetMessage(details
        ? `Dojah verification error: ${details}`
        : "Dojah returned an error callback without a response body. Check the Dojah dashboard using this verification reference.");
      setVerificationStarted(false);
      setWidgetCanResume(true);
    } else if (event === "close") {
      setWidgetMessage("The Dojah window was closed before verification was submitted. You can resume the same verification session.");
      setVerificationStarted(false);
      setWidgetCanResume(true);
    }
  }, []);

  async function startVerification() {
    setBusy(true);
    setError("");
    setWidgetMessage("");
    setWidgetCanResume(false);
    try {
      if (!/^[0-9]{11}$/.test(identityNumber)) { setError(`Enter your valid 11-digit ${identityType} before starting verification.`); return; }
      if (session?.identityCaptured) {
        // Resume only the already-captured identity; never mutate an active KYC session.
        setVerificationStarted(true);
        return;
      }
      if (!identityConsent) { setError(`Please consent to secure ${identityType} storage and its use for verification and account provisioning.`); return; }
      const nextSession = await startKycSession(identityType, identityNumber, identityConsent);
      setSession(nextSession);
      if (nextSession.identityType) setIdentityType(nextSession.identityType);
      setVerificationStarted(nextSession.status !== "APPROVED");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Dojah verification could not be started.");
    } finally {
      setBusy(false);
    }
  }

  const approved = session?.status === "APPROVED";
  const processing = Boolean(session && awaitingDecision(session.status));
  const needsManualReview = session?.status === "NEEDS_REVIEW";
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
          <div className="kyc-privacy-note"><ShieldCheck size={17}/><p><b>Your information is handled securely.</b> Your selected identity number is encrypted before storage and is never displayed again. Dojah separately performs identity and liveness checks.</p></div>
        </section>
        <section className="card kyc-widget-card">
          <div className="onboarding-wizard-actions"><Link href="/onboarding/profile"><ArrowLeft size={15}/>Previous</Link><Link href="/onboarding">Skip step <ArrowRight size={15}/></Link></div>
          <div className="sectiontitle"><div><h3>Dojah EasyOnboard</h3><p className="hint">Secure identity verification session</p></div></div>
          {session && <p className="hint">Verification status: <b>{statusText[session.status]}</b></p>}
          {loading ? <div className="empty">Checking your saved verification status…</div> : error ? <>
            <p className="error" role="alert">{error}</p>
            <button className="secondary" disabled={busy} onClick={() => void loadExistingSession()}>Retry status check</button>
          </> : !session ? <>
            <div className="empty"><ShieldCheck size={24}/><div><b>Enter your identity number to begin</b><p>Choose NIN or BVN and enter that same identity number in Dojah. When Dojah asks which identity document to verify, select the same type you selected here. PaySplit encrypts the number and checks whether Dojah returns matching identity evidence.</p></div></div>
            <label className="profile-form-label">Identity document
              <select value={identityType} onChange={event => { setIdentityType(event.target.value as "NIN" | "BVN"); setIdentityNumber(""); setIdentityConsent(false); }}>
                <option value="NIN">NIN (National Identification Number)</option>
                <option value="BVN">BVN (Bank Verification Number)</option>
              </select>
            </label>
            <label className="profile-form-label">11-digit identity number ({identityType})
              <input type="password" inputMode="numeric" autoComplete="off" maxLength={11} value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\D/g, "").slice(0, 11))} placeholder={`Enter your 11-digit ${identityType}`} />
            </label>
            <label className="kyc-consent"><input type="checkbox" checked={identityConsent} onChange={event => setIdentityConsent(event.target.checked)} /><span>I consent to PaySplit securely storing my selected identity number for identity verification and, after approval, sending it to Flutterwave when I choose to generate my permanent collection account.</span></label>
            <button className="primary" disabled={busy || identityNumber.length !== 11 || !identityConsent} onClick={() => void startVerification()}>{busy ? "Preparing secure session…" : "Continue to Dojah"} <ArrowRight size={16}/></button>
          </> : approved ? <>
            <div className="kyc-result approved"><CheckCircle2 size={28}/><h2>Passed</h2><p>Your identity verification was approved by the server after processing Dojah’s signed webhook.</p></div>
            {!session.identityCaptured ? <>
              <p className="hint">Your verification was completed before PaySplit securely captured your selected identity number. Enter it once to enable permanent account generation.</p>
              <label className="profile-form-label">Identity document
              <select value={identityType} onChange={event => { setIdentityType(event.target.value as "NIN" | "BVN"); setIdentityNumber(""); setIdentityConsent(false); }}>
                <option value="NIN">NIN (National Identification Number)</option>
                <option value="BVN">BVN (Bank Verification Number)</option>
              </select>
            </label>
            <label className="profile-form-label">11-digit identity number ({identityType})
                <input type="password" inputMode="numeric" autoComplete="off" maxLength={11} value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\D/g, "").slice(0, 11))} placeholder={`Enter your 11-digit ${identityType}`} />
              </label>
              <label className="kyc-consent"><input type="checkbox" checked={identityConsent} onChange={event => setIdentityConsent(event.target.checked)} /><span>I consent to PaySplit securely storing my selected identity number and sending it to Flutterwave when I choose to generate my permanent collection account.</span></label>
              <button className="primary" disabled={busy || identityNumber.length !== 11 || !identityConsent} onClick={() => void startVerification()}>{busy ? "Saving securely…" : "Save identity number"} <ArrowRight size={16}/></button>
            </> : <div className="kyc-result"><p>Your selected identity number has been securely captured. Visit your Profile to generate your permanent salary collection account.</p><Link className="primary" href="/profile">Go to Profile <ArrowRight size={16}/></Link></div>}
          </> : processing && !verificationStarted ? <>
            <div className="kyc-result"><ShieldCheck size={28}/><h2>{needsManualReview ? "Manual review required" : widgetCanResume ? "Verification window closed" : "Verification in progress"}</h2><p>{needsManualReview ? "Dojah completed the verification flow, but one or more identity, liveness or AML checks require manual review. PaySplit will not approve this account automatically. You cannot submit another verification while this review is pending." : widgetCanResume ? "Your verification was not marked as complete. Resume the same Dojah session to continue; this will not create a duplicate verification." : "Your details may have been submitted or the secure session may still be active. Refresh to check whether Dojah has returned a decision."}</p></div>
            {!session.identityCaptured && !needsManualReview && <>
              <p className="hint">Enter your selected identity number once so PaySplit can securely retain it for account setup.</p>
              <label className="profile-form-label">Identity document
              <select value={identityType} onChange={event => { setIdentityType(event.target.value as "NIN" | "BVN"); setIdentityNumber(""); setIdentityConsent(false); }}>
                <option value="NIN">NIN (National Identification Number)</option>
                <option value="BVN">BVN (Bank Verification Number)</option>
              </select>
            </label>
            <label className="profile-form-label">11-digit identity number ({identityType})
                <input type="password" inputMode="numeric" autoComplete="off" maxLength={11} value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\D/g, "").slice(0, 11))} placeholder={`Enter your 11-digit ${identityType}`} />
              </label>
              <label className="kyc-consent"><input type="checkbox" checked={identityConsent} onChange={event => setIdentityConsent(event.target.checked)} /><span>I consent to PaySplit securely storing my selected identity number and sending it to Flutterwave when I choose to generate my permanent collection account.</span></label>
              <button className="primary" disabled={busy || identityNumber.length !== 11 || !identityConsent} onClick={() => void startVerification()}>{busy ? "Saving securely…" : "Save identity number and continue"} <ArrowRight size={16}/></button>
            </>}
            {session.identityCaptured && !identityNumber && !needsManualReview && <div className="empty"><b>Resume securely</b><p>For privacy, your identity number is not retained in browser storage. Re-enter the same 11-digit number already submitted for this verification so Dojah can prefill it. This will not change the identity captured by PaySplit.</p><label className="profile-form-label">11-digit identity number ({session.identityType ?? identityType})<input type="password" inputMode="numeric" autoComplete="off" maxLength={11} value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\\D/g, "").slice(0, 11))}/></label><button className="primary" disabled={identityNumber.length !== 11} onClick={() => setVerificationStarted(true)}>Continue to Dojah <ArrowRight size={16}/></button></div>}
            {session.identityCaptured && !identityNumber && !needsManualReview && <div className="empty"><b>Resume securely</b><p>For privacy, your identity number is not retained in browser storage. Re-enter the same 11-digit number already submitted for this verification so Dojah can prefill it. This will not change the identity captured by PaySplit.</p><label className="profile-form-label">11-digit identity number ({session.identityType ?? identityType})<input type="password" inputMode="numeric" autoComplete="off" maxLength={11} value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\D/g, "").slice(0, 11))}/></label><button className="primary" disabled={identityNumber.length !== 11} onClick={() => setVerificationStarted(true)}>Continue to Dojah <ArrowRight size={16}/></button></div>}
            <div className="onboarding-wizard-actions" style={{ justifyContent: "flex-start", gap: 12 }}>
              {widgetCanResume && !needsManualReview && session.identityCaptured
                ? <button className="primary" disabled={busy || !session.identityCaptured} onClick={() => { setWidgetCanResume(false); setWidgetMessage(""); setVerificationStarted(true); }}>Resume verification <ArrowRight size={16}/></button>
                : <button className="primary" disabled aria-disabled="true">{needsManualReview ? "Awaiting manual review" : "Start verification"}</button>}
              <button className="secondary" disabled={refreshing} onClick={() => void loadExistingSession(true)}>{refreshing ? "Refreshing…" : "Refresh status"} <span aria-hidden="true">↻</span></button>
            </div>
          </> : terminal(session.status) ? <>
            <div className="kyc-result"><ShieldCheck size={28}/><h2>{statusText[session.status]}</h2><p>This verification attempt was not successful. You can start a new attempt if Dojah permits another submission.</p></div>
            <label className="profile-form-label">Identity document
              <select value={identityType} onChange={event => { setIdentityType(event.target.value as "NIN" | "BVN"); setIdentityNumber(""); setIdentityConsent(false); }}>
                <option value="NIN">NIN (National Identification Number)</option>
                <option value="BVN">BVN (Bank Verification Number)</option>
              </select>
            </label>
            <label className="profile-form-label">11-digit identity number ({identityType})
              <input type="password" inputMode="numeric" autoComplete="off" maxLength={11} value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\D/g, "").slice(0, 11))} placeholder={`Enter your 11-digit ${identityType}`} />
            </label>
            <label className="kyc-consent"><input type="checkbox" checked={identityConsent} onChange={event => setIdentityConsent(event.target.checked)} /><span>I consent to PaySplit securely storing my selected identity number and sending it to Flutterwave when I choose to generate my permanent collection account.</span></label>
            <button className="secondary" disabled={busy || identityNumber.length !== 11 || !identityConsent} onClick={() => void startVerification()}>{busy ? "Preparing…" : "Start verification again"}</button>
          </> : verificationStarted ? <>
            <p className="hint">Complete the provider instructions. Closing the widget does not approve or reject your account.</p>
            <div className="dojah-widget-frame"><DojahWidget appId={session.appId} publicKey={session.publicKey} widgetId={session.widgetId} referenceId={session.referenceId} identityType={session.identityType ?? identityType} identityNumber={identityNumber} onResponse={onWidgetResponse}/></div>
            <p className="hint">Verification reference: {session.referenceId}</p>
          </> : <>
            <div className="empty"><ShieldCheck size={24}/><div><b>Your verification session is ready</b><p>Start the secure Dojah flow when you are ready. Your existing session will be resumed.</p></div></div>
            <button className="primary" disabled={busy} onClick={() => void startVerification()}>{busy ? "Preparing…" : "Start verification"} <ArrowRight size={16}/></button>
          </>}
          {widgetMessage && <p className="feedback success-feedback" role="status">{widgetMessage}</p>}
        </section>
      </div>
      <p className="hint" style={{ marginTop: 14 }}>A widget callback is not proof of verification. Only the backend’s approved status, received through Dojah’s signed webhook, unlocks restricted financial actions.</p>
    </WorkspaceShell>
  );
}
