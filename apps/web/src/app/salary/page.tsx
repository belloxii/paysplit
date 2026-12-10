"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, WalletCards } from "lucide-react";
import { useRouter } from "next/navigation";
import { ApiError, AllocationRule, SalaryCycle, SalaryFrequency, SalarySchedule, WalletAccount, getRules, getSalaryCycles, getSalarySchedule, getWallets, runSalaryCycleNow, saveSalarySchedule } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);
const dateLabel = (date: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(date + "T12:00:00"));
const frequencies: { value: SalaryFrequency; label: string }[] = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "BIWEEKLY", label: "Every two weeks" },
  { value: "WEEKLY", label: "Weekly" },
];

export default function SalaryPage() {
  const router = useRouter();
  const [schedule, setSchedule] = useState<SalarySchedule | null>(null);
  const [cycles, setCycles] = useState<SalaryCycle[]>([]);
  const [wallets, setWallets] = useState<WalletAccount[]>([]);
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [frequency, setFrequency] = useState<SalaryFrequency>("MONTHLY");
  const [nextPayDate, setNextPayDate] = useState("");
  const [expectedAmount, setExpectedAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [active, setActive] = useState(true);
  const [runAmount, setRunAmount] = useState("");
  const [runKey, setRunKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const available = wallets.find(wallet => wallet.type === "AVAILABLE")?.balanceMinor ?? 0;
  const hasSavingsRules = rules.some(rule => rule.enabled && rule.destinationType !== "BENEFICIARY");
  const hasBeneficiaryRules = rules.some(rule => rule.enabled && rule.destinationType === "BENEFICIARY");

  async function refresh() {
    const [nextSchedule, history, walletData, ruleData] = await Promise.all([
      getSalarySchedule(), getSalaryCycles(), getWallets(), getRules(),
    ]);
    setSchedule(nextSchedule); setCycles(history); setWallets(walletData); setRules(ruleData);
    if (nextSchedule) {
      setFrequency(nextSchedule.frequency); setNextPayDate(nextSchedule.nextPayDate);
      setExpectedAmount(nextSchedule.expectedAmountMinor == null ? "" : String(nextSchedule.expectedAmountMinor / 100));
      setNotes(nextSchedule.notes ?? ""); setActive(nextSchedule.active);
    }
  }

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let mounted = true;
    Promise.all([getSalarySchedule(), getSalaryCycles(), getWallets(), getRules()])
      .then(([nextSchedule, history, walletData, ruleData]) => {
        if (!mounted) return;
        setSchedule(nextSchedule); setCycles(history); setWallets(walletData); setRules(ruleData);
        if (nextSchedule) {
          setFrequency(nextSchedule.frequency); setNextPayDate(nextSchedule.nextPayDate);
          setExpectedAmount(nextSchedule.expectedAmountMinor == null ? "" : String(nextSchedule.expectedAmountMinor / 100));
          setNotes(nextSchedule.notes ?? ""); setActive(nextSchedule.active);
        } else {
          const today = new Date();
          const future = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
          setNextPayDate(`${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, "0")}-${String(future.getDate()).padStart(2, "0")}`);
        }
      })
      .catch(cause => {
        if (!mounted) return;
        if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
        else setError(cause instanceof Error ? cause.message : "Unable to load salary planning data.");
      }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [router]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const expectedAmountMinor = expectedAmount.trim() ? Math.round(Number(expectedAmount) * 100) : null;
    if (expectedAmountMinor !== null && (!Number.isSafeInteger(expectedAmountMinor) || expectedAmountMinor <= 0)) {
      setError("Enter a valid expected salary amount."); return;
    }
    setSaving(true);
    try {
      const result = await saveSalarySchedule({ frequency, nextPayDate, expectedAmountMinor, active, notes: notes.trim() || null });
      setSchedule(result); setNotice("Salary schedule saved.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save your salary schedule."); }
    finally { setSaving(false); }
  }

  async function runNow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const amountMinor = Math.round(Number(runAmount) * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > available) {
      setError("Enter an amount greater than zero and no more than your Available balance."); return;
    }
    if (!hasSavingsRules) { setError("Add at least one enabled savings allocation rule before running a manual cycle."); return; }
    if (hasBeneficiaryRules) { setError("Manual runs only execute savings rules. Beneficiary payouts require a verified deposit and approved KYC."); return; }
    setRunning(true);
    try {
      const idempotencyKey = runKey ?? crypto.randomUUID();
      setRunKey(idempotencyKey);
      const result = await runSalaryCycleNow(amountMinor, idempotencyKey);
      setCycles(current => [result, ...current]); setRunAmount(""); setRunKey(null);
      await refresh(); setNotice("Manual salary cycle completed and recorded.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to run this salary cycle."); }
    finally { setRunning(false); }
  }

  return <WorkspaceShell>
    <PageHeading eyebrow="PAYDAY PLANNING" title="Salary schedule" description="Plan your next payday, track verified salary cycles and record deliberate manual allocation runs." />
    {(error || notice) && <p className={error ? "error" : "feedback success-feedback"} role="status">{error || notice}</p>}
    <div className="twocol" style={{ marginTop: 24 }}>
      <section className="card">
        <div className="panel-heading"><b>Pay schedule</b><span>{schedule?.active ? "ACTIVE" : "PLANNING"}</span></div>
        {loading ? <p className="muted">Loading salary schedule…</p> : <form className="rule-form" style={{ gridTemplateColumns: "1fr" }} onSubmit={save}>
          <div><label htmlFor="salary-frequency">Pay frequency</label><select id="salary-frequency" value={frequency} onChange={e => setFrequency(e.target.value as SalaryFrequency)}>{frequencies.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
          <div><label htmlFor="salary-date">Next expected payday</label><input id="salary-date" type="date" required value={nextPayDate} min={(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })()} onChange={e => setNextPayDate(e.target.value)} /></div>
          <div><label htmlFor="salary-expected">Expected salary (NGN, optional)</label><input id="salary-expected" type="number" min="0.01" step="0.01" value={expectedAmount} onChange={e => setExpectedAmount(e.target.value)} placeholder="e.g. 350000" /></div>
          <div><label htmlFor="salary-notes">Notes (optional)</label><textarea id="salary-notes" maxLength={240} rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Employer or payroll notes" /></div>
          <label className="checkbox-row"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /> Enable salary cycle tracking</label>
          <button className="primary" disabled={saving}>{saving ? "Saving…" : "Save schedule"}</button>
        </form>}
        <p className="helper-text">The schedule is a planning aid. Pay dates do not create deposits, move money or initiate transfers automatically.</p>
      </section>
      <section className="card">
        <div className="panel-heading"><b>Run a cycle now</b><span>AVAILABLE FUNDS</span></div>
        <div className="amountpreview">Verified Available balance<strong>{money(available)}</strong></div>
        <form onSubmit={runNow} className="rule-form" style={{ gridTemplateColumns: "1fr" }}>
          <div><label htmlFor="salary-run-amount">Amount to allocate (NGN)</label><input id="salary-run-amount" type="number" min="0.01" step="0.01" value={runAmount} onChange={e => { setRunAmount(e.target.value); setRunKey(null); }} placeholder="Amount to split" /></div>
          <button className="primary" disabled={running || loading || !schedule?.active || !hasSavingsRules || hasBeneficiaryRules || available <= 0}>{running ? "Running…" : "Run salary cycle now"}</button>
        </form>
        {!schedule?.active && <p className="helper-text">Save and activate a salary schedule before running a cycle.</p>}
        {hasBeneficiaryRules && <p className="helper-text">Manual cycles cannot execute bank payouts. A verified Flutterwave deposit is required for beneficiary rules.</p>}
        <p className="helper-text">Manual runs use your existing savings rules and Available balance. Each request is idempotent so retrying a network request will not split the same cycle twice.</p>
      </section>
    </div>
    <section className="card salary-account-panel" style={{ marginTop: 16 }}>
      <div className="salary-account-icon"><WalletCards size={20}/></div>
      <div className="salary-account-copy"><small>INCOMING SALARY COLLECTION</small><h3>Collection account details</h3><p>PaySplit currently supports temporary, amount-specific Flutterwave bank-transfer accounts. A persistent dedicated salary account is not yet available, so do not use a temporary account as a permanent payroll destination.</p><Link className="secondary linkbutton" href="/deposits">Create temporary bank-transfer details <ArrowUpRight size={14}/></Link></div>
      <span className="badge pending">TEMPORARY ONLY</span>
    </section>
    <section className="card" style={{ marginTop: 16 }}>
      <div className="panel-heading"><b>Salary cycle history</b><span>{cycles.length} CYCLES</span></div>
      {loading ? <p className="muted">Loading cycle history…</p> : cycles.length === 0 ? <div className="empty"><span>◷</span><div><b>No salary cycles recorded</b><p>Verified deposits will appear here once a schedule is active. You can also run an authorised manual cycle.</p></div></div> : <div className="tablewrap"><table><thead><tr><th>Pay date</th><th>Execution</th><th>Amount</th><th>Allocated</th><th>Remaining</th><th>Status</th></tr></thead><tbody>{cycles.map(cycle => <tr key={cycle.id}><td>{dateLabel(cycle.cycleDate)}</td><td>{cycle.executionType === "VERIFIED_DEPOSIT" ? "Verified deposit" : "Manual run"}</td><td>{money(cycle.amountMinor)}</td><td>{money(cycle.allocatedMinor)}</td><td>{money(cycle.remainingMinor)}</td><td><span className="badge pending">{cycle.status.replaceAll("_", " ")}</span></td></tr>)}</tbody></table></div>}
    </section>
  </WorkspaceShell>;
}
