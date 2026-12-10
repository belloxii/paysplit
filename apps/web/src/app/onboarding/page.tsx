"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, ClipboardList, ShieldCheck, WalletCards, Landmark, Split, CalendarClock } from "lucide-react";
import { ApiError, AllocationRule, Beneficiary, KycSession, SalarySchedule, SavingsWallet, getBeneficiaries, getCurrentKycSession, getRules, getSalarySchedule, getSavingsWallets } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

type ChecklistItem = { id: string; title: string; description: string; href: string; done: boolean; icon: typeof ShieldCheck; status: string };
export default function OnboardingPage() {
  const router = useRouter();
  const [kyc, setKyc] = useState<KycSession | null>(null);
  const [salary, setSalary] = useState<SalarySchedule | null>(null);
  const [wallets, setWallets] = useState<SavingsWallet[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    Promise.allSettled([getCurrentKycSession(), getSalarySchedule(), getSavingsWallets(), getBeneficiaries(), getRules()])
      .then(results => {
        if (!active) return;
        const failures = results.filter(result => result.status === "rejected");
        if (failures.some(result => result.status === "rejected" && result.reason instanceof ApiError && result.reason.status === 401)) {
          clearAccessToken(); router.replace("/login"); return;
        }
        if (failures.length) setWarning("Some setup information could not be loaded. Refresh this page to try again.");
        const [k, s, w, b, r] = results;
        if (k.status === "fulfilled") setKyc(k.value); else setKyc(null);
        if (s.status === "fulfilled") setSalary(s.value); 
        if (w.status === "fulfilled") setWallets(w.value);
        if (b.status === "fulfilled") setBeneficiaries(b.value);
        if (r.status === "fulfilled") setRules(r.value);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  const items: ChecklistItem[] = [
    { id: "identity", title: "Verify your identity", description: "Complete the secure Dojah identity and liveness checks.", href: "/kyc", done: kyc?.status === "APPROVED", icon: ShieldCheck, status: kyc?.status === "APPROVED" ? "Verified" : kyc?.status === "PENDING" || kyc?.status === "IN_PROGRESS" ? "In review / progress" : kyc?.status === "NEEDS_REVIEW" ? "Needs review" : kyc?.status === "FAILED" || kyc?.status === "ABANDONED" ? "Action required" : "Not started" },
    { id: "salary", title: "Set your salary schedule", description: "Add your expected payday and optional expected salary amount.", href: "/salary", done: Boolean(salary?.active), icon: CalendarClock, status: salary?.active ? "Configured" : "Not configured" },
    { id: "wallet", title: "Create your first savings wallet", description: "Set up a destination for savings, bills or a financial goal.", href: "/wallets", done: wallets.length > 0, icon: WalletCards, status: wallets.length ? `${wallets.length} wallet(s) created` : "Not started" },
    { id: "beneficiary", title: "Add a bank beneficiary", description: "Resolve and save a bank account you may want to pay.", href: "/recipients", done: beneficiaries.length > 0, icon: Landmark, status: beneficiaries.length ? `${beneficiaries.length} beneficiary(ies) saved` : "Not started" },
    { id: "rule", title: "Create your first split rule", description: "Choose a fixed amount or percentage and its destination.", href: "/allocations", done: rules.length > 0, icon: Split, status: rules.length ? `${rules.length} rule(s) configured` : "Not started" },
  ];
  const completed = items.filter(item => item.done).length;

  return <WorkspaceShell>
    <PageHeading eyebrow="GETTING STARTED" title="Setup checklist" description="Complete the essentials to prepare your PaySplit account. Your progress is based on saved account records, not sample data."/>
    {warning && <p className="feedback error-feedback" role="status">{warning}</p>}
    <section className="card onboarding-progress-card" style={{marginTop:20}}>
      <div className="onboarding-progress-head"><div><small>YOUR SETUP PROGRESS</small><h2>{completed} of {items.length} steps complete</h2></div><b>{Math.round(completed/items.length*100)}%</b></div>
      <div className="onboarding-progress"><span style={{width:`${completed/items.length*100}%`}}/></div>
      <p className="hint">Identity approval is required before beneficiary creation and other restricted financial actions. You can configure permitted account details while verification is pending.</p>
    </section>
    <section className="card onboarding-checklist" style={{marginTop:16}}>
      <div className="sectiontitle"><h3><ClipboardList size={17} style={{verticalAlign:"middle",marginRight:8}}/>Your setup steps</h3><span>{loading?"CHECKING…":`${items.length-completed} REMAINING`}</span></div>
      {loading ? <div className="empty">Checking your saved setup details…</div> : items.map((item,index) => {
        const Icon=item.icon;
        return <article className={item.done?"onboarding-step complete":"onboarding-step"} key={item.id}>
          <span className="onboarding-step-icon">{item.done?<CheckCircle2 size={20}/>:<Icon size={19}/>}</span>
          <div className="onboarding-step-copy"><small>STEP {index+1}</small><b>{item.title}</b><p>{item.description}</p><span>{item.status}</span></div>
          <Link href={item.href} className="onboarding-step-action">{item.done?"Review":"Continue"} <ArrowRight size={15}/></Link>
        </article>;
      })}
    </section>
    <p className="hint" style={{marginTop:15}}>Email verification, employer profile fields and persistent dedicated collection-account details are not included in this checklist until their complete backend workflows are available. No setup step moves money.</p>
  </WorkspaceShell>;
}
