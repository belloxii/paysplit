"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Fingerprint, IdCard, ShieldCheck, UserRound } from "lucide-react";
import { ApiError, getProfile, updateProfile, UserProfile } from "../../../lib/api";
import { getAccessToken } from "../../../lib/auth";
import { WorkspaceShell } from "../../../components/ui/workspace-shell";
import { PageHeading } from "../../../components/ui/page-heading";

const countries = [
  { code: "NG", name: "Nigeria", dial: "+234", nationalLength: 10 },
  { code: "GH", name: "Ghana", dial: "+233", nationalLength: 9 },
  { code: "KE", name: "Kenya", dial: "+254", nationalLength: 9 },
  { code: "ZA", name: "South Africa", dial: "+27", nationalLength: 9 },
  { code: "UG", name: "Uganda", dial: "+256", nationalLength: 9 },
  { code: "TZ", name: "Tanzania", dial: "+255", nationalLength: 9 },
  { code: "RW", name: "Rwanda", dial: "+250", nationalLength: 9 },
  { code: "ZM", name: "Zambia", dial: "+260", nationalLength: 9 },
  { code: "CM", name: "Cameroon", dial: "+237", nationalLength: 9 },
  { code: "SN", name: "Senegal", dial: "+221", nationalLength: 9 },
  { code: "GB", name: "United Kingdom", dial: "+44", nationalLength: 10 },
  { code: "US", name: "United States", dial: "+1", nationalLength: 10 },
  { code: "CA", name: "Canada", dial: "+1", nationalLength: 10 },
  { code: "AE", name: "United Arab Emirates", dial: "+971", nationalLength: 9 },
] as const;

export default function ProfileBasicsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("NG");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const country = countries.find(item => item.code === countryCode) ?? countries[0];

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getProfile().then(value => {
      if (!active) return;
      setProfile(value);
      const selectedCountry = countries.find(item => item.code === (value.countryCode || "NG")) ?? countries[0];
      setCountryCode(selectedCountry.code);
      const savedDigits = (value.phone ?? "").replace(/\D/g, "");
      const dialDigits = selectedCountry.dial.replace("+", "");
      const national = savedDigits.startsWith(dialDigits)
        ? savedDigits.slice(dialDigits.length)
        : savedDigits.startsWith("0") && savedDigits.length === selectedCountry.nationalLength + 1
          ? savedDigits.slice(1)
          : savedDigits;
      setPhone(national.slice(0, selectedCountry.nationalLength));
    }).catch(cause => {
      if (active) setError(cause instanceof ApiError ? cause.message : "Unable to load your profile.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    if (!new RegExp(`^[0-9]{${country.nationalLength}}$`).test(phone)) {
      setError(`Enter a valid ${country.nationalLength}-digit phone number for ${country.name}.`);
      return;
    }
    setSaving(true); setError("");
    try {
      await updateProfile({
        fullName: profile.fullName,
        phone: `${country.dial}${phone}`,
        countryCode,
        currency: profile.currency,
        employerName: profile.employerName,
      });
      router.push("/kyc");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save your profile.");
    } finally { setSaving(false); }
  }

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="ACCOUNT SETUP · STEP 1 OF 2" title="Profile basics" description="Confirm your country and phone number. Identity verification is the next step."/>
      <div className="kyc-screen-grid onboarding-wizard--compact" style={{ marginTop: 20 }}>
        <section className="card kyc-steps-card">
          <div className="sectiontitle">
            <div>
              <h3>Verification steps</h3>
              <p className="hint">Complete your profile first, then verify your identity and liveness securely.</p>
            </div>
          </div>
          <article className="kyc-step active">
            <span><UserRound size={19}/></span>
            <div><small>STEP 1</small><b>Profile Basics</b><p>Choose your country and confirm your phone number.</p></div>
          </article>
          <article className="kyc-step">
            <span><IdCard size={19}/></span>
            <div><small>STEP 2</small><b>Identity Verification</b><p>Submit your NIN or BVN and complete the secure Dojah verification.</p></div>
          </article>
          <article className="kyc-step">
            <span><Fingerprint size={19}/></span>
            <div><small>STEP 3</small><b>Biometrics Liveness</b><p>Complete the selfie and liveness checks within the Dojah session.</p></div>
          </article>
          <div className="kyc-privacy-note"><ShieldCheck size={17}/><p><b>Your information is handled securely.</b> Your profile details are used to set up your PaySplit account. Identity and liveness checks are completed through Dojah in the next steps.</p></div>
        </section>
        <section className="card onboarding-wizard-panel onboarding-wizard-panel--compact">
          <div className="onboarding-wizard-actions"><Link href="/dashboard"><ArrowLeft size={15}/> Dashboard</Link><Link href="/kyc">Skip to step 2 <ArrowRight size={15}/></Link></div>
          <h2>Contact details</h2>
          <p className="hint">Your country determines the calling code and expected phone-number length.</p>
          {loading ? <div className="empty">Loading your saved profile…</div> : profile ? <form className="settings-form" onSubmit={submit}>
            <label>Country
              <select required value={countryCode} onChange={event => {
                const next = countries.find(item => item.code === event.target.value) ?? countries[0];
                setCountryCode(next.code);
                setPhone(current => current.slice(0, next.nationalLength));
              }}>
                {countries.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
              </select>
            </label>
            <label>Phone number
              <span className="phone-input-group">
                <span className="phone-country-prefix" aria-label={`Country calling code ${country.dial}`}>{country.dial}</span>
                <input
                  required type="tel" inputMode="numeric" autoComplete="tel-national"
                  aria-label={`Phone number without country code, ${country.nationalLength} digits`}
                  minLength={country.nationalLength} maxLength={country.nationalLength}
                  pattern={`[0-9]{${country.nationalLength}}`}
                  placeholder={"0".repeat(country.nationalLength)}
                  value={phone}
                  onChange={event => setPhone(event.target.value.replace(/\\D/g, "").slice(0, country.nationalLength))}
                />
              </span>
              <small className="hint">Enter {country.nationalLength} digits. The {country.dial} country code is added automatically.</small>
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary full" type="submit" disabled={saving || phone.length !== country.nationalLength}>
              {saving ? "Saving contact details…" : "Save and continue to identity verification"} <ArrowRight size={16}/>
            </button>
          </form> : <p className="error" role="alert">{error || "Your profile could not be loaded."}</p>}
        </section>
      </div>
    </WorkspaceShell>
  );
}
