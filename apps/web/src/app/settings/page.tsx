"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, KeyRound, ShieldCheck, UserRound, Save, LogOut, Download } from "lucide-react";
import { ApiError, changePassword, getNotificationPreferences, getProfile, NotificationPreferences, updateNotificationPreferences, updateProfile, UserProfile, getUserDataExport } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loadError, setLoadError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [preferencesError, setPreferencesError] = useState("");
  const [securityError, setSecurityError] = useState("");
  const [exportError, setExportError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    Promise.all([getProfile(), getNotificationPreferences()]).then(([p, n]) => {
      if (active) { setProfile(p); setPreferences(n); }
    }).catch(cause => {
      if (active) setLoadError(cause instanceof Error ? cause.message : "Unable to load account settings.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setProfileError(""); setNotice(""); setSavingProfile(true);
    try {
      const updated = await updateProfile({
        fullName: profile.fullName, phone: profile.phone, countryCode: profile.countryCode,
        currency: profile.currency, employerName: profile.employerName,
      });
      setProfile(updated); setNotice("Your account details have been saved.");
    } catch (cause) { setProfileError(cause instanceof Error ? cause.message : "Unable to save your profile."); }
    finally { setSavingProfile(false); }
  }

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preferences) return;
    setPreferencesError(""); setNotice(""); setSavingPreferences(true);
    try {
      const updated = await updateNotificationPreferences({
        inAppEnabled: preferences.inAppEnabled,
        emailEnabled: preferences.emailEnabled,
        smsEnabled: preferences.smsEnabled,
      });
      setPreferences(updated); setNotice("Notification preferences saved. Email and SMS delivery will activate when those channels are configured.");
    } catch (cause) { setPreferencesError(cause instanceof Error ? cause.message : "Unable to save preferences."); }
    finally { setSavingPreferences(false); }
  }


  async function exportPersonalData() {
    setExportError(""); setNotice(""); setExporting(true);
    try {
      const data = await getUserDataExport();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "paysplit-personal-data-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setNotice("Your personal data export has been prepared. Keep the downloaded file secure; it includes beneficiary account numbers.");
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : "Unable to export your personal data.");
    } finally {
      setExporting(false);
    }
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSecurityError(""); setNotice("");
    if (newPassword !== confirmPassword) { setSecurityError("The new password and confirmation do not match."); return; }
    if (newPassword.length < 12) { setSecurityError("Use at least 12 characters for your new password."); return; }
    setChangingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      clearAccessToken();
      router.replace("/login?passwordChanged=1");
    } catch (cause) { setSecurityError(cause instanceof ApiError ? cause.message : "Unable to change your password."); }
    finally { setChangingPassword(false); }
  }

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="ACCOUNT & SECURITY" title="Profile & settings" description="Manage your account information, notification preferences and sign-in security."/>
      {loadError && <p className="error" role="alert" style={{marginTop:14}}>{loadError}</p>}
      {notice && <p className="feedback success-feedback" role="status" style={{marginTop:14}}>{notice}</p>}
      {loading ? <div className="card empty" style={{marginTop:20}}>Loading your account settings…</div> : <>
        <section className="card settings-profile-card" style={{marginTop:20}}>
          <span className="settings-profile-avatar"><UserRound size={22}/></span>
          <div><small>YOUR PAYSplit ACCOUNT</small><h2>{profile?.fullName}</h2><p>{profile?.email} · {profile?.emailVerified ? "Email verified" : "Email not verified"}</p></div>
          {profile?.emailVerified ? <span className="badge success">EMAIL VERIFIED</span> : <Link className="secondary linkbutton" href="/verify-email">Verify email</Link>}
        </section>

        <section className="settings-group card">
          <div className="sectiontitle"><h3><UserRound size={17}/> Account details</h3></div>
          {profile && <form className="settings-form" onSubmit={saveAccount}>
            <div className="tworow">
              <label>Full name<input required maxLength={120} value={profile.fullName} onChange={e=>setProfile({...profile,fullName:e.target.value})}/></label>
              <label>Email address<input value={profile.email} disabled readOnly/><small className="hint">Email address changes require a separate verification workflow.</small></label>
            </div>
            <div className="tworow">
              <label>Phone number<input autoComplete="tel" maxLength={30} value={profile.phone ?? ""} onChange={e=>setProfile({...profile,phone:e.target.value || null})} placeholder="+234…"/></label>
              <label>Country code<input required pattern="[A-Z]{2}" maxLength={2} value={profile.countryCode} onChange={e=>setProfile({...profile,countryCode:e.target.value.toUpperCase()})}/></label>
            </div>
            <div className="tworow">
              <label>Currency<input required pattern="[A-Z]{3}" maxLength={3} value={profile.currency} onChange={e=>setProfile({...profile,currency:e.target.value.toUpperCase()})}/></label>
              <label>Employer / organisation<input maxLength={160} value={profile.employerName ?? ""} onChange={e=>setProfile({...profile,employerName:e.target.value || null})} placeholder="Optional"/></label>
            </div>
            {profileError && <p className="error" role="alert">{profileError}</p>}
            <button className="primary" disabled={savingProfile}><Save size={15}/>{savingProfile ? "Saving…" : "Save account details"}</button>
          </form>}
        </section>

        <section className="settings-group card">
          <div className="sectiontitle"><h3><Bell size={17}/> Notification preferences</h3></div>
          {preferences && <form className="settings-form" onSubmit={savePreferences}>
            <label className="settings-toggle"><span><b>In-app notifications</b><small>Show payment, allocation and account alerts in PaySplit.</small></span><input type="checkbox" checked={preferences.inAppEnabled} onChange={e=>setPreferences({...preferences,inAppEnabled:e.target.checked})}/></label>
            <label className="settings-toggle"><span><b>Email notifications</b><small>Control non-critical email alerts. Security and identity-verification outcomes may still be sent as transactional messages. Delivery requires a configured email provider.</small></span><input type="checkbox" checked={preferences.emailEnabled} onChange={e=>setPreferences({...preferences,emailEnabled:e.target.checked})}/></label>
            <label className="settings-toggle"><span><b>SMS notifications</b><small>Save your preference for SMS alerts. Delivery is not active until an SMS provider is configured.</small></span><input type="checkbox" checked={preferences.smsEnabled} onChange={e=>setPreferences({...preferences,smsEnabled:e.target.checked})}/></label>
            {preferencesError && <p className="error" role="alert">{preferencesError}</p>}
            <button className="primary" disabled={savingPreferences}><Save size={15}/>{savingPreferences ? "Saving…" : "Save notification preferences"}</button>
          </form>}
        </section>

        <section className="settings-group card">
          <div className="sectiontitle"><h3><ShieldCheck size={17}/> Security</h3></div>
          <form className="settings-form" onSubmit={submitPassword}>
            <p className="hint">Changing your password revokes all existing bearer-token sessions. You will need to sign in again.</p>
            <label>Current password<input type="password" autoComplete="current-password" required value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label>
            <div className="tworow">
              <label>New password<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label>
              <label>Confirm new password<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></label>
            </div>
            {securityError && <p className="error" role="alert">{securityError}</p>}
            <button className="primary" disabled={changingPassword}><KeyRound size={15}/>{changingPassword ? "Updating…" : "Change password"}</button>
          </form>

          <div className="settings-item">
            <span className="settings-item-icon"><Download size={18}/></span>
            <span className="settings-item-copy"><b>Download your personal data</b><small>Export your profile, KYC status, salary schedule, notification preferences, wallets, beneficiaries, split rules, deposits and transfers as JSON. The file includes your salary-account and beneficiary account numbers.</small></span>
            {exportError && <p className="error" role="alert">{exportError}</p>}
            <button type="button" className="secondary" disabled={exporting} onClick={()=>void exportPersonalData()}>{exporting ? "Preparing…" : "Download data"}</button>
          </div>
          <div className="settings-item unavailable"><span className="settings-item-icon"><ShieldCheck size={18}/></span><span className="settings-item-copy"><b>Two-factor authentication</b><small>Not available until an MFA provider and recovery workflow are configured.</small></span><span className="settings-unavailable">Unavailable</span></div>
          <div className="settings-item unavailable"><span className="settings-item-icon"><LogOut size={18}/></span><span className="settings-item-copy"><b>Device management</b><small>Individual device/session listing and selective revocation are not available; password change revokes all existing sessions.</small></span><span className="settings-unavailable">Unavailable</span></div>
        </section>
      </>}
      <p className="hint" style={{marginTop:14}}>Email verification and password-reset workflows are available when outbound SMTP is configured. Email/SMS notification delivery and MFA remain inactive until their providers are configured and tested.</p>
    </WorkspaceShell>
  );
}
