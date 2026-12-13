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

const countryDiallingCodes: Record<string, string> = {
  NG: "+234", GH: "+233", KE: "+254", ZA: "+27", UG: "+256", TZ: "+255",
  RW: "+250", ZM: "+260", CM: "+237", SN: "+221", GB: "+44", US: "+1",
  CA: "+1", AE: "+971",
};

export default function ProfileBasicsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("NG");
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
      setPhone(value.phone ?? "");
      setCountryCode(value.countryCode || "NG");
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
      if (!/^[0-9]{11}$/.test(identityNumber)) throw new Error(`Enter your valid 11-digit ${identityType}.`);
      if (!identityConsent) throw new Error("Please consent to secure identity storage and verification.");
      await updateProfile({
        fullName: profile.fullName,
        phone: phone.trim(),
        countryCode: countryCode.trim().toUpperCase(),
        currency: profile.currency,
        employerName: profile.employerName,
      });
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
            <div><small>STEP 1</small><b>Profile Basics</b><p>Confirm your country and phone number, then choose your identity document.</p></div>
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
                        <label>Country<select required value={countryCode} onChange={event => setCountryCode(event.target.value)}><option value="NG">Nigeria</option><option value="GH">Ghana</option><option value="KE">Kenya</option><option value="ZA">South Africa</option><option value="UG">Uganda</option><option value="TZ">Tanzania</option><option value="RW">Rwanda</option><option value="ZM">Zambia</option><option value="CM">Cameroon</option><option value="SN">Senegal</option><option value="GB">United Kingdom</option><option value="US">United States</option><option value="CA">Canada</option><option value="AE">United Arab Emirates</option></select></label>
            <label>Phone number<input required type="tel" autoComplete="tel" maxLength={30} placeholder={`${countryDiallingCodes[countryCode] ?? "+"}…`} value={phone} onChange={event => setPhone(event.target.value)}/></label>
            <div className="sectiontitle"><h3>Identity verification</h3></div>
            <label>Identity document<select value={identityType} onChange={event => { setIdentityType(event.target.value as "NIN" | "BVN"); setIdentityNumber(""); setIdentityConsent(false); }}><option value="NIN">NIN (National Identification Number)</option><option value="BVN">BVN (Bank Verification Number)</option></select></label>
            <label>11-digit identity number ({identityType})<input type="password" inputMode="numeric" autoComplete="off" maxLength={11} required value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/\D/g, "").slice(0, 11))} placeholder={`Enter your 11-digit ${identityType}`}/></label>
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
