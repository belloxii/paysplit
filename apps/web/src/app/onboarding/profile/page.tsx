"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck, UserRound } from "lucide-react";
import { ApiError, getProfile, startKycSession, updateProfile, UserProfile } from "../../../lib/api";
import { setKycPrefill } from "../../../lib/kyc-prefill";
import { getAccessToken } from "../../../lib/auth";
import { WorkspaceShell } from "../../../components/ui/workspace-shell";
import { PageHeading } from "../../../components/ui/page-heading";

export default function ProfileBasicsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("NG");
  const [currency, setCurrency] = useState("NGN");
  const [employerName, setEmployerName] = useState("");
  const [identityType, setIdentityType] = useState<"NIN" | "BVN">("NIN");
  const [identityNumber, setIdentityNumber] = useState("");
  const [identityConsent, setIdentityConsent] = useState(false);
  const [identityType, setIdentityType] = useState<"NIN" | "BVN">("NIN");
  const [identityNumber, setIdentityNumber] = useState("");
  const [identityConsent, setIdentityConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getProfile().then(value => {
      if (!active) return;
      setProfile(value);
      setFullName(value.fullName ?? "");
      setPhone(value.phone ?? "");
      setCountryCode(value.countryCode || "NG");
      setCurrency(value.currency || "NGN");
      setEmployerName(value.employerName ?? "");
    }).catch(cause => {
      if (active) setError(cause instanceof ApiError ? cause.message : "Unable to load your profile.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true); setError("");
    try {
      await updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
        countryCode: countryCode.trim().toUpperCase(),
        currency: currency.trim().toUpperCase(),
        employerName: employerName.trim() || null,
      });
      if (!/^[0-9]{11}$/.test(identityNumber)) throw new Error(`Enter your valid 11-digit ${identityType}.`);
      if (!identityConsent) throw new Error("Please consent to secure identity storage and verification.");
      await startKycSession(identityType, identityNumber, identityConsent);
      setKycPrefill(identityType, identityNumber);
      if (!/^[0-9]{11}$/.test(identityNumber)) throw new Error(`Enter your valid 11-digit ${identityType}.`);
      if (!identityConsent) throw new Error("Please consent to secure identity storage and verification.");
      await startKycSession(identityType, identityNumber, identityConsent);
      setKycPrefill(identityType, identityNumber);
      router.push("/kyc");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save your profile.");
    } finally { setSaving(false); }
  }

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="WELCOME TO PAYSPLIT" title="Let’s set up your account" description="You can complete these steps now or skip any step and return to it later."/>
      <div className="onboarding-wizard" style={{ marginTop: 20 }}>
        <aside className="card kyc-steps-card">
          <div className="sectiontitle">
            <div>
              <h3>Verification steps</h3>
              <p className="hint">Complete your account setup in a few simple steps.</p>
            </div>
          </div>
          <article className="kyc-step active">
            <span><UserRound size={19}/></span>
            <div><small>STEP 1</small><b>Profile Basics</b><p>Confirm your name, phone number and country details.</p></div>
          </article>
          <article className="kyc-step">
            <span><ShieldCheck size={19}/></span>
            <div><small>STEP 2</small><b>Identity Verification</b><p>Verify your identity using the provider’s secure BVN/NIN flow.</p></div>
          </article>
          <article className="kyc-step">
            <span><ShieldCheck size={19}/></span>
            <div><small>STEP 3</small><b>Biometrics Liveness</b><p>Complete the selfie and liveness prompts in the same secure Dojah session.</p></div>
          </article>
          <div className="kyc-privacy-note">
            <ShieldCheck size={17}/>
            <p><b>Your information is handled securely.</b> Your identity number is encrypted by PaySplit and held only in page memory while the Dojah widget opens. It is not saved in browser storage or placed in a URL.</p>
          </div>
        </aside>
        <section className="card onboarding-wizard-panel">
          <div className="onboarding-wizard-actions"><Link href="/dashboard"><ArrowLeft size={15}/> Dashboard</Link><Link href="/kyc">Skip step <ArrowRight size={15}/></Link></div>
          <h2>Profile Basics</h2>
          <p className="hint">Add your contact details and choose the identity document you want to verify with. You will enter its number once here.</p>
          {loading ? <div className="empty">Loading your saved profile…</div> : profile ? <form className="settings-form" onSubmit={submit}>
            <label>Full name<input required maxLength={120} autoComplete="name" value={fullName} onChange={event => setFullName(event.target.value)}/></label>
            <label>Phone number<input required autoComplete="tel" maxLength={30} placeholder="+234…" value={phone} onChange={event => setPhone(event.target.value)}/></label>
            <div className="tworow">
              <label>Country code<input required pattern="[A-Za-z]{2}" maxLength={2} value={countryCode} onChange={event => setCountryCode(event.target.value.toUpperCase())}/></label>
              <label>Currency<input required pattern="[A-Za-z]{3}" maxLength={3} value={currency} onChange={event => setCurrency(event.target.value.toUpperCase())}/></label>
            </div>
            <label>Employer / organisation <span className="hint">(optional)</span><input maxLength={160} value={employerName} onChange={event => setEmployerName(event.target.value)}/></label>
            <div className="sectiontitle"><h3>Identity verification</h3></div>
            <label>Identity document<select value={identityType} onChange={event => { setIdentityType(event.target.value as "NIN" | "BVN"); setIdentityNumber(""); setIdentityConsent(false); }}><option value="NIN">NIN (National Identification Number)</option><option value="BVN">BVN (Bank Verification Number)</option></select></label>
            <label>11-digit identity number ({identityType})<input type="password" inputMode="numeric" autoComplete="off" maxLength={11} required value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\D/g, "").slice(0, 11))} placeholder={`Enter your 11-digit ${identityType}`}/></label>
            <label className="kyc-consent"><input type="checkbox" checked={identityConsent} onChange={event => setIdentityConsent(event.target.checked)}/><span>I consent to PaySplit securely storing my selected identity number for verification and, after approval, sending it to Flutterwave when I request a permanent collection account.</span></label>
            <div className="sectiontitle"><h3>Identity verification</h3></div>
            <label>Identity document<select value={identityType} onChange={event => { setIdentityType(event.target.value as "NIN" | "BVN"); setIdentityNumber(""); setIdentityConsent(false); }}><option value="NIN">NIN (National Identification Number)</option><option value="BVN">BVN (Bank Verification Number)</option></select></label>
            <label>11-digit identity number ({identityType})<input type="password" inputMode="numeric" autoComplete="off" maxLength={11} required value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\\D/g, "").slice(0, 11))} placeholder={`Enter your 11-digit ${identityType}`}/></label>
            <label className="kyc-consent"><input type="checkbox" checked={identityConsent} onChange={event => setIdentityConsent(event.target.checked)}/><span>I consent to PaySplit securely storing my selected identity number for verification and, after approval, sending it to Flutterwave when I request a permanent collection account.</span></label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary full" disabled={saving || identityNumber.length !== 11 || !identityConsent}>{saving ? "Saving profile and preparing verification…" : "Save and continue to Dojah"} <ArrowRight size={16}/></button>
          </form> : <p className="error" role="alert">{error || "Your profile could not be loaded."}</p>}
          <p className="hint" style={{ marginTop: 16 }}>You can skip this step. Missing information can be added later in Profile & Settings.</p>
        </section>
      </div>
    </WorkspaceShell>
  );
}
