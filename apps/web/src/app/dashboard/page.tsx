"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, CalendarDays, LockKeyhole, Split, Wallet } from "lucide-react";
import { ApiError, AllocationRule, Deposit, KycSession, SalarySchedule, Transfer, UserProfile, WalletAccount, getCurrentKycSession, getDeposits, getProfile, getRules, getSalarySchedule, getTransfers, getWallets } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
import { StatCard } from "../../components/dashboard/stat-card";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(minor / 100);
const when = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const shortMonth = (value: Date) => new Intl.DateTimeFormat("en-NG", { month: "short" }).format(value);
const successful = (status: string) => status.toUpperCase().includes("SUCCESS");

type MonthFlow = { key: string; label: string; incoming: number; outgoing: number };

export default function DashboardPage() {
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [wallets, setWallets] = useState<WalletAccount[]>([]);
  const [schedule, setSchedule] = useState<SalarySchedule | null>(null);
  const [kyc, setKyc] = useState<KycSession | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [kycChecked, setKycChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getAccessToken()) return;
    let active = true;
    Promise.all([
      getProfile(),
      getCurrentKycSession().catch(cause => {
        if (cause instanceof ApiError && cause.status === 404) return null;
        throw cause;
      })
    ])
      .then(([profileData, kycData]) => {
        if (!active) return;
        setProfile(profileData);
        setKyc(kycData);
      })
      .catch(cause => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Unable to check your account setup status.");
      })
      .finally(() => { if (active) setKycChecked(true); });
    Promise.all([getRules(), getDeposits(), getWallets(), getTransfers(), getSalarySchedule()])
      .then(([ruleData, depositData, walletData, transferData, salaryData]) => {
        if (active) {
          setRules(ruleData);
          setDeposits(depositData);
          setWallets(walletData);
          setTransfers(transferData);
          setSchedule(salaryData);
        }
      })
      .catch(cause => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Unable to load dashboard data.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const verifiedDeposits = deposits.filter(deposit => deposit.source !== "SIMULATED");
  const successfulDeposits = verifiedDeposits.filter(deposit => successful(deposit.status));
  const successfulTransfers = transfers.filter(transfer => successful(transfer.status));
  const deposited = successfulDeposits.reduce((sum, item) => sum + item.amountMinor, 0);
  const allocated = successfulDeposits.reduce((sum, item) => sum + item.totalAllocatedMinor, 0);
  const available = wallets.find(wallet => wallet.type === "AVAILABLE")?.balanceMinor ?? 0;
  const savings = wallets.filter(wallet => wallet.type === "SAVINGS").reduce((sum, wallet) => sum + wallet.balanceMinor, 0);
  const pendingPayouts = wallets.find(wallet => wallet.type === "PAYOUT_HOLD")?.balanceMinor ?? 0;
  const totalWallets = available + savings + pendingPayouts;
  const latest = deposits[0];
  const activeRules = rules.filter(rule => rule.enabled);
  const identityVerified = kyc?.status === "APPROVED";
  const profileComplete = Boolean(profile?.fullName?.trim() && profile?.phone?.trim() && profile?.countryCode && profile?.currency);
  const onboardingHref = profileComplete ? "/kyc" : "/onboarding/profile";
  const onboardingAction = profileComplete ? "Continue to verification" : "Continue to profile";

  const monthlyFlow = useMemo<MonthFlow[]>(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => new Date(now.getFullYear(), now.getMonth() - 5 + index, 1));
    return months.map(month => {
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
      const incoming = successfulDeposits.filter(item => {
        const date = new Date(item.receivedAt);
        return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
      }).reduce((sum, item) => sum + item.amountMinor, 0);
      const outgoing = successfulTransfers.filter(item => {
        const date = new Date(item.createdAt);
        return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
      }).reduce((sum, item) => sum + item.amountMinor, 0);
      return { key, label: shortMonth(month), incoming, outgoing };
    });
  }, [successfulDeposits, successfulTransfers]);

  const chartMax = Math.max(1, ...monthlyFlow.flatMap(item => [item.incoming, item.outgoing]));
  const availablePct = totalWallets ? available / totalWallets * 100 : 0;
  const savingsPct = totalWallets ? savings / totalWallets * 100 : 0;
  const nextPayday = schedule?.active && schedule.nextPayDate
    ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(schedule.nextPayDate + "T12:00:00"))
    : "Not configured";

  return (
    <WorkspaceShell>
      <PageHeading
        eyebrow="YOUR PAYSplit WORKSPACE"
        title="Good to see you."
        description="A live overview of your verified deposits, wallet balances and allocation plan."
        action={<Link className="primary linkbutton" href="/deposits"><ArrowDownToLine size={16}/> Add funds</Link>}
      />
      {error && <p className="error" role="alert">{error}</p>}
      {kycChecked && !identityVerified && (
        <section className="card onboarding-prompt" style={{ margin: "18px 0", padding: 22, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18, flexWrap: "wrap", background: "linear-gradient(110deg,#edf7ff,#f8fbfe)", borderColor: "#dceeff" }}>
          <div style={{ minWidth: 220, flex: "1 1 300px" }}>
            <small style={{ color: "#168bd5", fontWeight: 800, letterSpacing: ".7px" }}>ACCOUNT SETUP</small>
            <h2 style={{ font: "800 19px Manrope", margin: "7px 0" }}>Complete Onboarding</h2>
            <p className="hint" style={{ margin: 0 }}>Verify your account to unlock splitting and get a dedicated account number.</p>
          </div>
          <Link className="primary linkbutton" href={onboardingHref}>{onboardingAction} <ArrowUpRight size={16}/></Link>
        </section>
      )}

      <section className="dashboard-salary-card card">
        <div>
          <small>AVAILABLE WALLET BALANCE</small>
          <h2>{loading ? "Loading…" : money(available)}</h2>
          <p>Funds currently available in your PaySplit wallet.</p>
        </div>
        <div className="dashboard-salary-meta">
          <span><CalendarDays size={16}/> Next expected payday</span>
          <b>{nextPayday}</b>
          <Link href="/salary">Manage salary schedule <ArrowUpRight size={14}/></Link>
        </div>
      </section>

      <div className="stats dashboard-stats">
        <StatCard label="Verified income received" value={loading ? "—" : money(deposited)} note="Excludes simulated test deposits" Icon={ArrowDownToLine}/>
        <StatCard label="Allocated from verified income" value={loading ? "—" : money(allocated)} note="Recorded allocations on verified deposits" Icon={Split}/>
        <StatCard label="Total wallet balances" value={loading ? "—" : money(totalWallets)} note="Available, savings and pending payout funds" Icon={Wallet}/>
        <StatCard label="Active split rules" value={loading ? "—" : String(activeRules.length)} note={`${rules.length} rules configured in total`} Icon={LockKeyhole}/>
      </div>

      <div className="dashboard-grid">
        <section className="card dashboard-chart-card">
          <div className="sectiontitle">
            <div><h3>Income & payout cash flow</h3><p className="hint">Successful records from the last six calendar months.</p></div>
            <Link href="/transactions">View ledger</Link>
          </div>
          {loading ? <div className="empty">Loading cash-flow history…</div> : monthlyFlow.every(item => item.incoming === 0 && item.outgoing === 0) ? <div className="empty">Your cash-flow chart will appear when verified deposits or successful payouts are recorded.</div> : <>
            <div className="cashflow-legend"><span><i className="cashflow-in"/> Verified income</span><span><i className="cashflow-out"/> Successful payouts</span></div>
            <div className="cashflow-chart" role="img" aria-label="Bar chart of successful verified income and payouts for the last six months">
              {monthlyFlow.map(month => <div className="cashflow-month" key={month.key}>
                <div className="cashflow-bars">
                  <span className="cashflow-bar incoming" title={`Verified income: ${money(month.incoming)}`} style={{ height: `${Math.max(month.incoming ? 3 : 0, month.incoming / chartMax * 100)}%` }}/>
                  <span className="cashflow-bar outgoing" title={`Successful payouts: ${money(month.outgoing)}`} style={{ height: `${Math.max(month.outgoing ? 3 : 0, month.outgoing / chartMax * 100)}%` }}/>
                </div>
                <small>{month.label}</small>
              </div>)}
            </div>
            <div className="cashflow-scale"><span>{money(chartMax)}</span><span>Amounts shown in NGN</span></div>
          </>}
        </section>

        <section className="card dashboard-partition-card">
          <div className="sectiontitle"><div><h3>Salary partition</h3><p className="hint">Your configured destinations and allocation methods.</p></div><Link href="/allocations">Edit rules</Link></div>
          <div className="partition-summary">
            <div className="partition-count"><b>{activeRules.length}</b><small>Active rules</small></div>
            <div><b>{activeRules.length ? "Plan configured" : "No active plan yet"}</b><p>{activeRules.length ? "Incoming funds are evaluated against your enabled rules." : "Add a wallet or beneficiary rule to begin."}</p><Link href="/allocations">Manage salary rules <ArrowUpRight size={14}/></Link></div>
          </div>
          <div className="partition-rule-list">
            {activeRules.slice(0, 4).map(rule => <div className="partition-rule" key={rule.id}><span><i/>{rule.name}</span><b>{rule.type === "FIXED" ? money(rule.value) : `${(rule.value / 100).toFixed(2)}%`}</b></div>)}
            {!activeRules.length && <p className="hint">No active rules to display.</p>}
          </div>
          <p className="hint">The ring represents a visual summary of configured rule count, not a percentage of salary allocated. No salary forecast is inferred.</p>
        </section>
      </div>

      <div className="dashboard-grid dashboard-lower">
        <section className="card">
          <div className="sectiontitle"><h3>Wallet balance distribution</h3><Link href="/destinations">View destinations</Link></div>
          {loading ? <p className="hint">Loading wallet balances…</p> : totalWallets === 0 ? <div className="empty">Verified wallet balances will appear here after funds are received.</div> : <div className="wallet-distribution-body">
            <div className="wallet-donut" role="img" aria-label={`Available ${money(available)}, savings ${money(savings)}, pending payouts ${money(pendingPayouts)}`} style={{ background: `conic-gradient(#35a5ed 0 ${availablePct}%, #172536 ${availablePct}% ${availablePct + savingsPct}%, #dce6ef ${availablePct + savingsPct}% 100%)` }}><div><small>Total balances</small><b>{money(totalWallets)}</b></div></div>
            <div className="wallet-legend"><div><i className="available-dot"/><span>Available</span><b>{money(available)}</b></div><div><i className="savings-dot"/><span>Savings wallets</span><b>{money(savings)}</b></div><div><i className="pending-dot"/><span>Pending payouts</span><b>{money(pendingPayouts)}</b></div></div>
          </div>}
        </section>

        <section className="card">
          <div className="sectiontitle"><h3>Recent activity</h3><Link href="/transactions">View all</Link></div>
          {loading ? <p className="hint">Loading recent activity…</p> : latest ? <div className="recent-deposit">
            <span className="recent-deposit-icon"><ArrowDownToLine size={18}/></span>
            <div><b>{latest.source === "SIMULATED" ? "Simulated test deposit" : "Incoming deposit"}</b><small>{when(latest.receivedAt)} · {latest.status}</small></div>
            <strong>{money(latest.amountMinor)}</strong>
          </div> : <div className="empty">No deposit activity yet.</div>}
          <div className="quick-links"><Link href="/allocations">Split rules <ArrowUpRight size={14}/></Link><Link href="/onboarding">Setup checklist <ArrowUpRight size={14}/></Link></div>
        </section>
      </div>

      <p className="hint dashboard-safety-note">Only verified Flutterwave deposits are counted as income. Simulated deposits remain labelled test records and never increase balances. Pending payouts remain ring-fenced; external transfers are subject to approved KYC and server-side payout controls.</p>
    </WorkspaceShell>
  );
}
