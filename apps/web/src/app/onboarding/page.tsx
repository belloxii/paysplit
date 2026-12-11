"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, ClipboardList, ShieldCheck, WalletCards, Landmark, Split, CalendarClock, UserRound, MailCheck } from "lucide-react";
import { ApiError, AllocationRule, Beneficiary, KycSession, SalarySchedule, SavingsWallet, UserProfile, VirtualAccount, getBeneficiaries, getCurrentKycSession, getProfile, getRules, getSalarySchedule, getSavingsWallets, getVirtualAccounts } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

type SetupItem = { id: string; title: string; description: string; href: string; done: boolean; icon: typeof ShieldCheck; status: string };

export default function OnboardingPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [kyc, setKyc] = useState<KycSession | null>(null);
  const [salary, setSalary] = useState<SalarySchedule | null>(null);
  const [wallets, setWallets] = useState<SavingsWallet[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [rules, setRules] = useState<AllocationRule[]>([]);\n  const [accounts, setAccounts] = useState<VirtualAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    const getOptionalKycSession = async () => {
      try { return await getCurrentKycSession(); }
      catch (cause) { if (cause instanceof ApiError && cause.status === 404) return null; throw cause; }
    };
    Promise.allSettled([getProfile(), getOptionalKycSession(), getSalarySchedule(), getSavingsWallets(), getBeneficiaries(), getRules(), getVirtualAccounts()])
      .then(results => {
        if (!active) return;
        const failures = results.filter(result => result.status === "rejected");
        if (failures.some(result => result.status === "rejected" && result.reason instanceof ApiError && result.reason.status === 401)) {
          clearAccessToken(); router.replace("/login"); return;
        }
        if (failures.length) setWarning("Some setup information could not be loaded. Refresh this page to try again. Unavailable steps are not counted as complete.");
        const [profileResult, kycResult, salaryResult, walletResult, beneficiaryResult, rulesResult, accountResult] = results;
        if (profileResult.status === "fulfilled") setProfile(profileResult.value);
        if (kycResult.status === "fulfilled") setKyc(kycResult.value);
        if (salaryResult.status === "fulfilled") setSalary(salaryResult.value);
        if (walletResult.status === "fulfilled") setWallets(walletResult.value);
        if (beneficiaryResult.status === "fulfilled") setBeneficiaries(beneficiaryResult.value);
        if (rulesResult.status === "fulfilled") setRules(rulesResult.value);\n        if (accountResult.status === "fulfilled") setAccounts(accountResult.value);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  const profileComplete = Boolean(profile?.fullName?.trim() && profile?.phone?.trim() && profile?.countryCode && profile?.currency);
  const identityDone = kyc?.status === "APPROVED";
  const setupItems: SetupItem[] = [
    { id: "salary", title: "Add your salary source and payday", description: "Save your expected pay frequency, date and optional salary amount.", href: "/salary", done: Boolean(salary?.active), icon: CalendarClock, status: salary?.active ? "Schedule saved" : "Not configured" },
    { id: "collection-account", title: "Create your permanent collection account", description: "Provision a reusable NGN bank account for incoming salary. Approved KYC is required.", href: "/collection-account", done: accounts.some(account => account.accountType === "STATIC"), icon: Landmark, status: accounts.some(account => account.accountType === "STATIC") ? "Permanent account active" : "Not provisioned" },\n    { id: "wallet", title: "Create your first wallet", description: "Choose a goal, category and optional target amount.", href: "/wallets", done: wallets.length > 0, icon: WalletCards, status: wallets.length ? `${wallets.length} wallet(s) created` : "Not started" },
    { id: "beneficiary", title: "Add a beneficiary", description: "Resolve a Nigerian bank account before saving it as a destination. KYC approval is required.", href: "/recipients", done: beneficiaries.length > 0, icon: Landmark, status: beneficiaries.length ? `${beneficiaries.length} beneficiary(ies) saved` : "Not started" },
    { id: "rule", title: "Create your first split rule", description: "Choose a fixed amount or percentage and select its destination.", href: "/allocations", done: rules.length > 0, icon: Split, status: rules.length ? `${rules.length} rule(s) configured` : "Not started" },
  ];
  const setupCompleted = setupItems.filter(item => item.done).length;
  const stages = [
    { title: "Create your PaySplit account", description: "Your account has been created and you are signed in.", done: true, icon: UserRound, href: "/settings", status: "Account active" },
    { title: "Complete your profile basics", description: "Confirm your name, phone, country and preferred currency.", done: profileComplete, icon: MailCheck, href: "/onboarding/profile", status: profileComplete ? "Profile saved" : "Profile details needed" },
    { title: "Verify your identity and liveness", description: "Complete the secure Dojah identity and liveness flow. You can skip and return later.", done: identityDone, icon: ShieldCheck, href: "/kyc", status: identityDone ? "Identity approved" : kyc?.status ? kyc.status.replaceAll("_", " ") : "Not started" },
    { title: "Complete your salary setup", description: "Add your salary schedule, destinations and first split rule.", done: setupCompleted === setupItems.length, icon: ClipboardList, href: "/salary", status: `${setupCompleted} of ${setupItems.length} setup tasks complete` },
  ];
  const completedStages = stages.filter(stage => stage.done).length;
  const progress = Math.round(completedStages / stages.length * 100);

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="ACCOUNT SETUP" title="Complete your PaySplit setup" description="Your progress is based on information saved to your account. You can leave and resume at any time."/>
      {warning && <p className="feedback error-feedback" role="status">{warning}</p>}
      <section className="card onboarding-progress-card" style={{ marginTop: 20 }}>
        <div className="onboarding-progress-head"><div><small>ACCOUNT SETUP PROGRESS</small><h2>{completedStages} of {stages.length} stages complete</h2></div><b>{progress}%</b></div>
        <div className="onboarding-progress"><span style={{ width: `${progress}%` }}/></div>
        <p className="hint">Progress reflects saved backend records, not button clicks. Identity approval is required before beneficiary creation and other restricted financial actions. Completing setup does not initiate a deposit or move money.</p>
      </section>
      <section className="card onboarding-checklist onboarding-stages" style={{ marginTop: 16 }}>
        <div className="sectiontitle"><h3>Account setup</h3><span>{loading ? "CHECKING…" : `${stages.length - completedStages} STAGES REMAINING`}</span></div>
        {loading ? <div className="empty">Checking your saved account details…</div> : stages.map((stage, index) => {
          const Icon = stage.icon;
          return <article className={stage.done ? "onboarding-step complete" : "onboarding-step"} key={stage.title}>
            <span className="onboarding-step-icon">{stage.done ? <CheckCircle2 size={20}/> : <Icon size={19}/>}</span>
            <div className="onboarding-step-copy"><small>STEP {index + 1}</small><b>{stage.title}</b><p>{stage.description}</p><span>{stage.status}</span></div>
            <Link className="onboarding-step-action" href={stage.href}>{stage.done ? "Review" : "Continue"} <ArrowRight size={15}/></Link>
          </article>;
        })}
      </section>
      <section className="card onboarding-checklist" style={{ marginTop: 16 }}>
        <div className="sectiontitle"><div><h3>Salary setup checklist</h3><p className="hint">These saved records prepare your first allocation plan.</p></div><span>{setupCompleted}/{setupItems.length} COMPLETE</span></div>
        {loading ? <div className="empty">Loading checklist…</div> : setupItems.map((item, index) => {
          const Icon = item.icon;
          return <article className={item.done ? "onboarding-step complete" : "onboarding-step"} key={item.id}>
            <span className="onboarding-step-icon">{item.done ? <CheckCircle2 size={20}/> : <Icon size={19}/>}</span>
            <div className="onboarding-step-copy"><small>SETUP {index + 1}</small><b>{item.title}</b><p>{item.description}</p><span>{item.status}</span></div>
            <Link className="onboarding-step-action" href={item.href}>{item.done ? "Review" : "Continue"} <ArrowRight size={15}/></Link>
          </article>;
        })}
      </section>
      <p className="hint" style={{ marginTop: 15 }}>Permanent account setup is tracked separately from temporary, amount-specific payment accounts. No setup step moves money.</p>
    </WorkspaceShell>
  );
}
