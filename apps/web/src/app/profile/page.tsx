"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell, Check, ChevronRight, CircleHelp, Copy, LockKeyhole, Save,
  ShieldCheck, UserRound, Wallet, WalletCards
} from "lucide-react";
import {
  ApiError, changePassword, getCurrentKycSession, getNotificationPreferences,
  getProfile, getSavingsWallets, getSalarySchedule, getVirtualAccounts, getWallets, WalletAccount,
  createPermanentVirtualAccount, NotificationPreferences, SalaryFrequency, SavingsWallet,
  UserProfile, VirtualAccount, updateNotificationPreferences, updateProfile,
  saveSalarySchedule, getProfilePhoto, uploadProfilePhoto
} from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";

type SalaryForm = {
  frequency: SalaryFrequency;
  nextPayDate: string;
  expectedAmount: string;
  active: boolean;
};

const money = (minor: number, currency: string) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 2 })
    .format(minor / 100);

const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric" }).format(new Date(value));


async function compressProfilePhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width > 6000 || bitmap.height > 6000) {
      throw new Error("Choose an image with dimensions below 6000 × 6000 pixels.");
    }
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not process this image.");
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      256,
      256,
    );
    const blob = await new Promise<Blob | null>(resolve =>
      canvas.toBlob(resolve, "image/jpeg", 0.58),
    );
    if (!blob) throw new Error("Your browser could not compress this image.");
    if (blob.size > 150 * 1024) {
      const smaller = await new Promise<Blob | null>(resolve =>
        canvas.toBlob(resolve, "image/jpeg", 0.42),
      );
      if (!smaller) throw new Error("Your browser could not compress this image.");
      return new File([smaller], "profile-photo.jpg", { type: "image/jpeg" });
    }
    return new File([blob], "profile-photo.jpg", { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [salary, setSalary] = useState<SalaryForm>({
    frequency: "MONTHLY", nextPayDate: "", expectedAmount: "", active: true
  });
  const [wallets, setWallets] = useState<SavingsWallet[]>([]);
  const [accounts, setAccounts] = useState<VirtualAccount[]>([]);
  const [balances, setBalances] = useState<WalletAccount[] | null>(null);
  const [kycStatus, setKycStatus] = useState("UNAVAILABLE");
  const [kycIdentityType, setKycIdentityType] = useState<"NIN" | "BVN" | null>(null);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSalary, setSavingSalary] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loadError, setLoadError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [salaryError, setSalaryError] = useState("");
  const [preferencesError, setPreferencesError] = useState("");
  const [accountError, setAccountError] = useState("");
  const [notice, setNotice] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    Promise.allSettled([
      getProfile(), getNotificationPreferences(), getSalarySchedule(),
      getSavingsWallets(), getVirtualAccounts(), getCurrentKycSession(), getWallets()
    ] as const).then(results => {
      if (!active) return;
      const [p, n, s, w, a, k, b] = results;
      const failures: string[] = [];
      if (p.status === "fulfilled") setProfile(p.value);
      else failures.push("profile");
      if (n.status === "fulfilled") setPreferences(n.value);
      else failures.push("notification preferences");
      if (s.status === "fulfilled" && s.value) {
        setSalary({
          frequency: s.value.frequency,
          nextPayDate: s.value.nextPayDate,
          expectedAmount: s.value.expectedAmountMinor == null ? "" : String(s.value.expectedAmountMinor / 100),
          active: s.value.active
        });
      } else if (s.status === "rejected") failures.push("salary schedule");
      if (w.status === "fulfilled") setWallets(w.value.filter(item => !item.archived));
      else failures.push("wallet summaries");
      if (b.status === "fulfilled") setBalances(b.value);
      else failures.push("account balance");
      if (a.status === "fulfilled") setAccounts(a.value);
      else failures.push("account details");
      if (k.status === "fulfilled") { setKycStatus(k.value.status); setKycIdentityType(k.value.identityType); }
      else if (k.reason instanceof ApiError && k.reason.status === 404) setKycStatus("NOT_STARTED");
      else { setKycStatus("UNAVAILABLE"); failures.push("verification status"); }
      if (failures.length) setLoadError("Some profile information could not be loaded: " + failures.join(", ") + ". Check your connection and refresh.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);


  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (!profile?.profilePhotoUrl) {
      setPhotoPreview(null);
      return;
    }
    getProfilePhoto().then(blob => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setPhotoPreview(objectUrl);
    }).catch(() => {
      if (active) setPhotoPreview(null);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [profile?.profilePhotoUrl]);

  useEffect(() => () => {
    if (photoPreview?.startsWith("blob:")) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  async function handleProfilePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const original = event.target.files?.[0];
    event.target.value = "";
    if (!original) return;
    setPhotoError("");
    if (!["image/jpeg", "image/png"].includes(original.type)) {
      setPhotoError("Choose a JPEG or PNG image.");
      return;
    }
    if (original.size > 5 * 1024 * 1024) {
      setPhotoError("Choose an image smaller than 5 MB.");
      return;
    }
    setUploadingPhoto(true);
    try {
      const compressed = await compressProfilePhoto(original);
      const updated = await uploadProfilePhoto(compressed);
      setProfile(updated);
      setPhotoPreview(URL.createObjectURL(compressed));
      setNotice("Profile picture updated.");
    } catch (cause) {
      setPhotoError(cause instanceof Error ? cause.message : "Unable to update your profile picture.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  const nameParts = useMemo(() => {
    const parts = (profile?.fullName ?? "").trim().split(/\s+/).filter(Boolean);
    return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
  }, [profile?.fullName]);
  const initials = (profile?.fullName ?? "PaySplit").split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const staticAccount = accounts.find(item => item.accountType === "STATIC") ?? null;
  const account = staticAccount ?? accounts[0] ?? null;
  const totalWalletBalance = wallets.reduce((sum, wallet) => sum + wallet.balanceMinor, 0);
  const isAdmin = profile?.role === "ADMIN";
  const verified = kycStatus === "APPROVED";

  async function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setProfileError(""); setNotice(""); setSavingProfile(true);
    try {
      const updated = await updateProfile({
        fullName: [nameParts.first, nameParts.last].filter(Boolean).join(" "),
        phone: profile.phone, countryCode: profile.countryCode,
        currency: profile.currency, employerName: profile.employerName
      });
      setProfile(updated); setNotice("Personal details saved.");
    } catch (cause) { setProfileError(cause instanceof Error ? cause.message : "Unable to save personal details."); }
    finally { setSavingProfile(false); }
  }

  async function submitSalary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!salary.nextPayDate) { setSalaryError("Choose your next expected payday."); return; }
    setSalaryError(""); setNotice(""); setSavingSalary(true);
    try {
      const expectedAmountMinor = salary.expectedAmount.trim() ? Math.round(Number(salary.expectedAmount) * 100) : null;
      if (expectedAmountMinor !== null && (!Number.isFinite(expectedAmountMinor) || expectedAmountMinor <= 0)) {
        setSalaryError("Enter a valid monthly salary amount."); return;
      }
      await saveSalarySchedule({
        frequency: salary.frequency, nextPayDate: salary.nextPayDate,
        expectedAmountMinor, active: salary.active, notes: null
      });
      setNotice("Salary schedule saved.");
    } catch (cause) { setSalaryError(cause instanceof Error ? cause.message : "Unable to save salary details."); }
    finally { setSavingSalary(false); }
  }

  async function submitPreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!preferences) return;
    setPreferencesError(""); setNotice(""); setSavingPreferences(true);
    try {
      const updated = await updateNotificationPreferences({
        inAppEnabled: preferences.inAppEnabled,
        emailEnabled: preferences.emailEnabled,
        smsEnabled: preferences.smsEnabled
      });
      setPreferences(updated); setNotice("Notification preferences saved.");
    } catch (cause) { setPreferencesError(cause instanceof Error ? cause.message : "Unable to save notification preferences."); }
    finally { setSavingPreferences(false); }
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoadError(""); setNotice("");
    if (newPassword !== confirmPassword) { setLoadError("Your new password and confirmation do not match."); return; }
    if (newPassword.length < 12) { setLoadError("Use at least 12 characters for your new password."); return; }
    setChangingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      clearAccessToken();
      router.replace("/login?passwordChanged=1");
    } catch (cause) { setLoadError(cause instanceof ApiError ? cause.message : "Unable to change your password."); }
    finally { setChangingPassword(false); }
  }

  async function submitPermanentAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAccountError(""); setNotice("");
    if (isAdmin) { setAccountError("Salary collection accounts are not available to administrator accounts."); return; }
    if (!verified) { setAccountError("Complete identity verification before generating your salary collection account."); return; }
    setCreatingAccount(true);
    try {
      const created = await createPermanentVirtualAccount(crypto.randomUUID());
      setAccounts(current => [created, ...current.filter(item => item.id !== created.id && item.accountType !== "STATIC")]);
      setNotice("Your salary collection account has been created.");
    } catch (cause) {
      setAccountError(cause instanceof Error ? cause.message : "Unable to generate your salary collection account. Please try again.");
    } finally {
      setCreatingAccount(false);
    }
  }

  async function copyAccountNumber() {
    if (!account?.accountNumber) return;
    try { await navigator.clipboard.writeText(account.accountNumber); setNotice("Account number copied."); }
    catch { setAccountError("Your browser could not copy the account number."); }
  }

  return (
    <WorkspaceShell>
      <div className="profile-page">
        <div className="profile-page-heading">
          <div><span className="profile-eyebrow">ACCOUNT</span><h1>Profile &amp; Settings</h1><p>Manage your personal information, salary details and account security.</p></div>
          <span className={isAdmin ? "profile-kyc-pill" : verified ? "profile-kyc-pill verified" : "profile-kyc-pill unverified"}><ShieldCheck size={15}/>{isAdmin ? "Administrator" : verified ? "Verified" : "Unverified"}</span>
        </div>
        {loadError && <p className="profile-feedback error" role="alert">{loadError}</p>}
        {notice && <p className="profile-feedback success" role="status"><Check size={15}/>{notice}</p>}
        {loading ? <div className="profile-loading">Loading your profile…</div> : (
          <div className="profile-layout">
            <aside className="profile-sidebar">
              <section className="profile-identity-card">
                <div className="profile-identity-top">
                  <span className="profile-avatar-large">{photoPreview ? <img className="profile-avatar-image" src={photoPreview} alt="Your profile picture"/> : initials || <UserRound size={26}/>}</span>
                  <div><h2>{profile?.fullName ?? "Your PaySplit account"}</h2><span className={isAdmin ? "profile-tier verified" : verified ? "profile-tier verified" : "profile-tier"}>{isAdmin ? "Administrator account" : verified ? "Identity verified" : "Verification pending"}</span></div>
                </div>
                <div className="profile-meta-row"><span>Account ID</span><b title={profile?.id ?? ""}>{profile?.accountId ?? "Not available"}</b></div>
                <div className="profile-meta-row"><span>Member since</span><b>{profile?.createdAt ? dateLabel(profile.createdAt) : "Not available"}</b></div>
                <input ref={photoInputRef} className="profile-photo-input" type="file" accept="image/jpeg,image/png" onChange={handleProfilePhotoChange}/>
                <button className="profile-photo-button" type="button" disabled={uploadingPhoto} onClick={() => photoInputRef.current?.click()}>{uploadingPhoto ? "Uploading picture…" : "Change profile picture"}</button>
                {photoError && <p className="profile-photo-error" role="alert">{photoError}</p>}
                <p className="profile-muted-note">JPEG or PNG. Cropped and compressed to 256 × 256 pixels.</p>
              </section>

              <section className="profile-card profile-account-card">
                <h3><WalletCards size={17}/>Salary Collection Account</h3>
                {isAdmin ? <p className="profile-empty">Identity verification and salary collection accounts are not applicable to administrator accounts.</p> : staticAccount ? <>
                  <span className="profile-field-label">Account Number</span>
                  <div className="profile-account-number"><strong>{staticAccount.accountNumber}</strong><button type="button" onClick={copyAccountNumber} aria-label="Copy account number"><Copy size={16}/></button></div>
                  <span className="profile-field-label">Bank Name</span><b>{staticAccount.bankName}</b>
                  <span className="profile-field-label">Account Type</span><b>Permanent salary collection account</b>
                  <span className="profile-field-label">Status</span><b>{staticAccount.status}</b>
                  <p className="profile-account-help">Share these details with your employer or anyone sending money to your PaySplit salary account.</p>
                </> : <>
                  {account && <>
                    <span className="profile-field-label">Existing payment account</span>
                    <div className="profile-account-number"><strong>{account.accountNumber}</strong><button type="button" onClick={copyAccountNumber} aria-label="Copy account number"><Copy size={16}/></button></div>
                    <span className="profile-field-label">Bank Name</span><b>{account.bankName}</b>
                  </>}
                  {!verified ? <p className="profile-empty">Complete and pass identity verification to generate your permanent salary collection account.</p> : <>
                    <p className="profile-account-help">Generate your dedicated NGN account to receive salary payments. PaySplit will not debit your external bank account.</p>
                    <form className="profile-account-generation-form" onSubmit={submitPermanentAccount}>
                      <p className="profile-account-help">Your {kycIdentityType ?? "NIN/BVN"} was securely captured during identity verification. Generate your dedicated NGN salary collection account without entering it again.</p>
                      {accountError && <p className="error" role="alert">{accountError}</p>}
                      <button className="profile-primary-button" type="submit" disabled={creatingAccount}>
                        <WalletCards size={15}/>{creatingAccount ? "Generating account…" : "Generate Account"}
                      </button>
                    </form>
                  </>}
                </>}
              </section>

              <section className="profile-card profile-account-card">
                <h3><Wallet size={17}/>Account Balance</h3>
                {balances ? <>
                  <span className="profile-field-label">Available balance</span>
                  <div className="profile-account-number"><strong>{money(balances.find(item => item.type === "AVAILABLE")?.balanceMinor ?? 0, "NGN")}</strong></div>
                  <span className="profile-field-label">Total including savings and pending payouts</span>
                  <b>{money(balances.reduce((sum, item) => sum + item.balanceMinor, 0), "NGN")}</b>
                  <p className="profile-account-help">Money split into savings or payouts is not part of your available balance.</p>
                </> : <p className="profile-empty">Your balance could not be loaded.</p>}
              </section>

              <section className="profile-wallets">
                <div className="profile-section-heading"><h3><Wallet size={17}/>Wallets</h3><Link href="/wallets">View all</Link></div>
                {wallets.length ? wallets.slice(0, 4).map(wallet => (
                  <Link href="/wallets" className="profile-wallet-row" key={wallet.id}>
                    <span className="profile-wallet-icon"><Wallet size={16}/></span>
                    <span className="profile-wallet-copy"><b>{wallet.name}</b><small>{wallet.category.replace("_", " ")}</small></span>
                    <strong>{money(wallet.balanceMinor, wallet.currency)}<ChevronRight size={14}/></strong>
                  </Link>
                )) : <p className="profile-empty">No active wallets yet.</p>}
                {wallets.length > 0 && <div className="profile-wallet-total"><span>Total wallet balance</span><b>{money(totalWalletBalance, profile?.currency ?? "NGN")}</b></div>}
              </section>

              <section className="profile-help-card">
                <CircleHelp size={20}/><h3>Here to help</h3>
                <p>Need help with your account? Visit your notifications for PaySplit updates.</p>
                <Link href="/notifications">Open notifications <ChevronRight size={14}/></Link>
              </section>
            </aside>

            <div className="profile-main-column">
              <section className="profile-card">
                <h3>Personal details</h3>
                {profile ? <form className="profile-form" onSubmit={submitProfile}>
                  <div className="profile-form-grid">
                    <label>First name<input required value={nameParts.first} onChange={e => setProfile({...profile, fullName: [e.target.value, nameParts.last].filter(Boolean).join(" ")})}/></label>
                    <label>Last name<input value={nameParts.last} onChange={e => setProfile({...profile, fullName: [nameParts.first, e.target.value].filter(Boolean).join(" ")})}/></label>
                    <label>Email address<input type="email" value={profile.email} readOnly disabled/></label>
                    <label>Phone number<input type="tel" value={profile.phone ?? ""} placeholder="Add your phone number" onChange={e => setProfile({...profile, phone: e.target.value || null})}/></label>
                  </div>
                  {profileError && <p className="error" role="alert">{profileError}</p>}
                  <div className="profile-form-actions"><span>Email address changes require a separate verification process.</span><button className="profile-primary-button" disabled={savingProfile}><Save size={15}/>{savingProfile ? "Saving…" : "Save personal details"}</button></div>
                </form> : <p className="profile-empty">Personal details are currently unavailable.</p>}
              </section>

              <section className="profile-card">
                <div className="profile-card-heading"><h3>Salary income source</h3><Link href="/salary">Manage salary schedule</Link></div>
                <form className="profile-form" onSubmit={submitSalary}>
                  <label>Employer<input value={profile?.employerName ?? ""} onChange={e => profile && setProfile({...profile, employerName: e.target.value || null})} placeholder="Add your employer or income source"/></label>
                  <div className="profile-form-grid">
                    <label>Salary frequency<select value={salary.frequency} onChange={e => setSalary({...salary, frequency: e.target.value as SalaryFrequency})}><option value="MONTHLY">Monthly</option><option value="BIWEEKLY">Biweekly</option><option value="WEEKLY">Weekly</option></select></label>
                    <label>Expected salary amount<input type="text" inputMode="decimal" maxLength={14} pattern="[0-9]+([.][0-9]{1,2})?" value={salary.expectedAmount} onChange={e => setSalary({...salary, expectedAmount: e.target.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1").replace(/^(\d*\.\d{0,2}).*$/, "$1")})} placeholder="Enter amount"/></label>
                    <label>Next expected payday<input type="date" value={salary.nextPayDate} onChange={e => setSalary({...salary, nextPayDate: e.target.value})}/></label>
                    <label className="profile-schedule-toggle"><input type="checkbox" checked={salary.active} onChange={e => setSalary({...salary, active: e.target.checked})}/> Salary schedule active</label>
                  </div>
                  {salaryError && <p className="error" role="alert">{salaryError}</p>}
                  <div className="profile-form-actions"><span>Salary details are used to plan your allocations.</span><button className="profile-primary-button" disabled={savingSalary}><Save size={15}/>{savingSalary ? "Saving…" : "Save salary details"}</button></div>
                </form>
              </section>

              <section className="profile-card">
                <h3>Notifications</h3>
                {preferences ? <form className="profile-notification-form" onSubmit={submitPreferences}>
                  <label><span><b>Push notifications</b><small>In-app alerts about your account and transactions.</small></span><input type="checkbox" checked={preferences.inAppEnabled} onChange={e => setPreferences({...preferences, inAppEnabled: e.target.checked})}/></label>
                  <label><span><b>SMS alerts</b><small>Text-message alerts when an SMS provider is configured.</small></span><input type="checkbox" checked={preferences.smsEnabled} onChange={e => setPreferences({...preferences, smsEnabled: e.target.checked})}/></label>
                  <label><span><b>Email notifications</b><small>Email updates when email delivery is configured.</small></span><input type="checkbox" checked={preferences.emailEnabled} onChange={e => setPreferences({...preferences, emailEnabled: e.target.checked})}/></label>
                  {preferencesError && <p className="error" role="alert">{preferencesError}</p>}
                  <div className="profile-form-actions"><span>Preferences are saved to your PaySplit account.</span><button className="profile-primary-button" disabled={savingPreferences}><Save size={15}/>{savingPreferences ? "Saving…" : "Save preferences"}</button></div>
                </form> : <p className="profile-empty">Notification preferences are unavailable.</p>}
              </section>

              <section className="profile-card profile-security-card">
                <div><h3><LockKeyhole size={17}/>Security</h3><b>Password</b><p>Keep your account secure by updating your password regularly.</p></div>
                <Link href="/settings" className="profile-outline-button">Change password <ChevronRight size={14}/></Link>
              </section>
              <p className="profile-footnote">Your identity verification status is based on the latest KYC result received by PaySplit.</p>
            </div>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
