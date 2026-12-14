"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { ApiError, changePassword, getProfile, updateProfile, UserProfile, AdminKycAmlEnforcementSettings, getAdminKycAmlEnforcementSettings, updateAdminKycAmlEnforcementSettings } from "../../../lib/api";
import { clearAccessToken, getAccessToken } from "../../../lib/auth";
import { PageHeading } from "../../../components/ui/page-heading";

const date = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "long" }).format(new Date(value));

export default function AdminSettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [notice, setNotice] = useState("");\n  const [amlSettings, setAmlSettings] = useState<AdminKycAmlEnforcementSettings | null>(null);\n  const [amlSettingsError, setAmlSettingsError] = useState("");\n  const [savingAmlSettings, setSavingAmlSettings] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getAdminKycAmlEnforcementSettings().then(value => {\n      if (active) setAmlSettings(value);\n    }).catch(cause => {\n      if (active) setAmlSettingsError(cause instanceof Error ? cause.message : "Unable to load AML enforcement settings.");\n    });\n    getProfile().then(value => {
      if (!active) return;
      setProfile(value);
      const parts = (value.fullName ?? "").trim().split(/\s+/);
      setFirstName(parts.shift() ?? "");
      setLastName(parts.join(" "));
      setPhone(value.phone ?? "");
    }).catch(cause => {
      if (active) setLoadError(cause instanceof Error ? cause.message : "Unable to load administrator profile.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function toggleAmlEnforcement(enabled: boolean) {
    if (!amlSettings || savingAmlSettings) return;
    setSavingAmlSettings(true); setAmlSettingsError(""); setNotice("");
    try {
      const updated = await updateAdminKycAmlEnforcementSettings(enabled);
      setAmlSettings(updated);
      setNotice(updated.amlEnforcementEnabled
        ? "AML enforcement is ON. KYC approvals require a passing AML result or a recorded compliance clearance."
        : "DEMO MODE: AML enforcement is OFF. This setting is restricted to the isolated demo environment.");
    } catch (cause) {
      setAmlSettingsError(cause instanceof Error ? cause.message : "Unable to update AML enforcement.");
      try { setAmlSettings(await getAdminKycAmlEnforcementSettings()); } catch { /* retain last known setting */ }
    } finally { setSavingAmlSettings(false); }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
    if (!fullName) { setProfileError("Enter your first and last name."); return; }
    setSaving(true); setProfileError(""); setNotice("");
    try {
      const updated = await updateProfile({
        fullName, phone: phone.trim() || null, countryCode: profile.countryCode,
        currency: profile.currency, employerName: profile.employerName,
      });
      setProfile(updated);
      setNotice("Administrator profile updated. The change was recorded in the audit log.");
    } catch (cause) {
      setProfileError(cause instanceof Error ? cause.message : "Unable to update administrator profile.");
    } finally { setSaving(false); }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordError(""); setNotice("");
    if (newPassword !== confirmPassword) { setPasswordError("The new password and confirmation do not match."); return; }
    if (newPassword.length < 12) { setPasswordError("Use at least 12 characters for your new password."); return; }
    setChangingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      clearAccessToken();
      router.replace("/login?passwordChanged=1");
    } catch (cause) {
      setPasswordError(cause instanceof ApiError ? cause.message : "Unable to change your password.");
    } finally { setChangingPassword(false); }
  }

  return (
    <>
    
      <PageHeading eyebrow="ADMINISTRATOR ACCOUNT" title="Settings" description="Manage your administrator profile and sign-in security."/>
      {loadError && <p className="error" role="alert" style={{marginTop:14}}>{loadError}</p>}
      {notice && <p className="feedback success-feedback" role="status" style={{marginTop:14}}>{notice}</p>}
      {loading ? <section className="card empty" style={{marginTop:18}}>Loading administrator settings…</section> : <>
        <section className="card" style={{marginTop:18}}>
          <div className="sectiontitle"><h3><UserRound size={17}/> Personal details</h3></div>
          <div className="stats" style={{marginBottom:18}}>
            <div><small className="hint">Administrator account ID</small><b>{profile?.accountId ?? "—"}</b></div>
            <div><small className="hint">Account created</small><b>{profile?.createdAt ? date(profile.createdAt) : "—"}</b></div>
            <div><small className="hint">Country and currency</small><b>{profile?.countryCode ?? "—"} · {profile?.currency ?? "—"}</b></div>
          </div>
          <form className="settings-form" onSubmit={saveProfile}>
            <div className="tworow">
              <label>First name<input required maxLength={80} value={firstName} onChange={event=>setFirstName(event.target.value)}/></label>
              <label>Last name<input required maxLength={80} value={lastName} onChange={event=>setLastName(event.target.value)}/></label>
            </div>
            <div className="tworow">
              <label>Email address<input value={profile?.email ?? ""} disabled readOnly/></label>
              <label>Phone number<input autoComplete="tel" maxLength={30} value={phone} onChange={event=>setPhone(event.target.value)} placeholder="+234…"/></label>
            </div>
            {profileError && <p className="error" role="alert">{profileError}</p>}
            <button className="primary" disabled={saving}><Save size={15}/>{saving ? "Saving…" : "Save profile"}</button>
          </form>
        </section>
        <section className="card" style={{marginTop:18}}>
          <div className="sectiontitle"><h3><ShieldCheck size={17}/> Security</h3></div>
          <form className="settings-form" onSubmit={savePassword}>
            <p className="hint">Changing your password revokes existing bearer-token sessions. You will be asked to sign in again.</p>
            <label>Current password<input type="password" autoComplete="current-password" required value={currentPassword} onChange={event=>setCurrentPassword(event.target.value)}/></label>
            <div className="tworow">
              <label>New password<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={newPassword} onChange={event=>setNewPassword(event.target.value)}/></label>
              <label>Confirm new password<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)}/></label>
            </div>
            {passwordError && <p className="error" role="alert">{passwordError}</p>}
            <button className="primary" disabled={changingPassword}><KeyRound size={15}/>{changingPassword ? "Updating…" : "Change password"}</button>
          </form>
        </section>
      </>}
    
    </>
  );
}
