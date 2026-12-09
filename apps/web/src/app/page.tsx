"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AllocationPreview,
  AllocationRule,
  AllocationRuleType,
  ApiError,
  createRule,
  createFlutterwaveCheckout,
  deleteRule,
  getDeposits,
  getRules,
  previewAllocation,
  simulateDeposit,
  Deposit,
} from "../lib/api";
import { clearAccessToken, getAccessToken } from "../lib/auth";

const money = (minorUnits: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minorUnits / 100);

const formatRuleValue = (rule: AllocationRule) =>
  rule.type === "FIXED"
    ? money(rule.value)
    : `${(rule.value / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 })}% of income`;

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

export default function Home() {
  const router = useRouter();
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [income, setIncome] = useState("600000");
  const [preview, setPreview] = useState<AllocationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [ruleName, setRuleName] = useState("");
  const [ruleType, setRuleType] = useState<AllocationRuleType>("FIXED");
  const [ruleValue, setRuleValue] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const incomeMinor = useMemo(() => {
    const amount = Number(income);
    return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : 0;
  }, [income]);

  const assigned = preview?.totalAllocatedMinor ?? 0;
  const remaining = preview?.remainingMinor ?? incomeMinor;
  const percentageAssigned = incomeMinor > 0
    ? Math.min(100, (assigned / incomeMinor) * 100)
    : 0;

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login");
      return;
    }

    let active = true;
    async function loadWorkspace() {
      try {
        const [loadedRules, loadedDeposits] = await Promise.all([getRules(), getDeposits()]);
        if (!active) return;
        setRules(loadedRules);
        setDeposits(loadedDeposits);
        const result = await previewAllocation(60_000_000);
        if (active) setPreview(result);
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          clearAccessToken();
          router.replace("/login");
        } else {
          setError(cause instanceof Error ? cause.message : "Unable to load your workspace.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadWorkspace();
    return () => { active = false; };
  }, [router]);

  async function refreshPreview() {
    setError("");
    setSuccess("");
    if (!incomeMinor) {
      setError("Enter an income amount greater than zero.");
      return;
    }
    setBusy(true);
    try {
      setPreview(await previewAllocation(incomeMinor));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to calculate your preview.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const enteredValue = Number(ruleValue);
    if (!ruleName.trim() || !Number.isFinite(enteredValue) || enteredValue <= 0) {
      setError("Enter a rule name and a value greater than zero.");
      return;
    }
    if (ruleType === "PERCENTAGE" && enteredValue > 100) {
      setError("A percentage rule cannot exceed 100%.");
      return;
    }

    setBusy(true);
    try {
      const storedValue = Math.round(enteredValue * 100);
      const created = await createRule({
        name: ruleName.trim(),
        type: ruleType,
        value: storedValue,
        priority: rules.length,
        enabled: true,
        destinationType: "LABEL",
        destinationReference: null,
      });
      const nextRules = [...rules, created].sort((a, b) => a.priority - b.priority);
      setRules(nextRules);
      setRuleName("");
      setRuleValue("");
      setShowRuleForm(false);
      setSuccess("Allocation rule added.");
      if (incomeMinor) setPreview(await previewAllocation(incomeMinor));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save this rule.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteRule(rule: AllocationRule) {
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await deleteRule(rule.id);
      const nextRules = rules.filter(item => item.id !== rule.id);
      setRules(nextRules);
      setSuccess(`${rule.name} was removed from your plan.`);
      if (incomeMinor) setPreview(await previewAllocation(incomeMinor));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to remove this rule.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFlutterwavePayment() {
    setError("");
    setSuccess("");
    if (!incomeMinor) {
      setError("Enter an income amount greater than zero.");
      return;
    }
    setBusy(true);
    try {
      const checkout = await createFlutterwaveCheckout(incomeMinor);
      window.location.assign(checkout.checkoutUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to start Flutterwave checkout.");
      setBusy(false);
    }
  }

  async function handleSimulateDeposit() {
    setError("");
    setSuccess("");
    if (!incomeMinor) {
      setError("Enter an income amount greater than zero.");
      return;
    }
    setBusy(true);
    try {
      const result = await simulateDeposit(incomeMinor, crypto.randomUUID());
      setDeposits(current => [result, ...current]);
      setPreview({
        depositAmountMinor: result.amountMinor,
        totalAllocatedMinor: result.totalAllocatedMinor,
        remainingMinor: result.remainingMinor,
        allocations: result.allocations.map(item => ({
          ruleId: item.ruleId ?? "",
          name: item.destinationName,
          amountMinor: item.amountMinor,
        })),
      });
      setSuccess("Demo deposit recorded. No money was moved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to record this demo deposit.");
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    clearAccessToken();
    router.replace("/login");
  }

  if (loading) {
    return <main className="loading-screen"><span className="brand-icon">P</span><p>Preparing your PaySplit workspace…</p></main>;
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/"><span className="brand-icon">P</span> paysplit</Link>
        <p className="side-label">WORKSPACE</p>
        <Link className="nav-link active" href="/">▦ &nbsp; Overview</Link>
        <a className="nav-link" href="#allocations">⇄ &nbsp; Allocations</a>
        <a className="nav-link" href="#activity">◷ &nbsp; Activity</a>
        <div className="side-bottom">
          <div className="tip"><b>Make payday count.</b><p>Your money, with a plan for every naira.</p></div>
          <div className="user">
            <span className="avatar">PS</span>
            <span><b>Personal workspace</b><small>Private account</small></span>
            <button className="logout" onClick={handleLogout} aria-label="Sign out" title="Sign out">↗</button>
          </div>
        </div>
      </aside>

      <section className="main">
        <header className="topbar">
          <span>Workspace <i>/</i> Overview</span>
          <span className="demo">● FLUTTERWAVE TEST CHECKOUT</span>
        </header>

        <div className="content">
          <div className="welcome">
            <div>
              <p className="eyebrow">YOUR PERSONAL MONEY PLAN</p>
              <h1>Your money, <em>in good hands.</em></h1>
              <p className="muted">A clearer plan for every payday starts here.</p>
            </div>
            <button className="primary" onClick={() => document.getElementById("income")?.focus()}>＋ Plan a deposit</button>
          </div>

          {(error || success) && (
            <div className={error ? "feedback error-feedback" : "feedback success-feedback"} role="status">
              <span>{error || success}</span>
              <button onClick={() => { setError(""); setSuccess(""); }} aria-label="Dismiss message">×</button>
            </div>
          )}

          <div className="stats">
            <article className="stat dark">
              <span>Planned income</span>
              <strong>{money(incomeMinor)}</strong>
              <small>Illustrative amount · NGN</small>
            </article>
            <article className="stat">
              <span>Assigned to your goals</span>
              <strong>{money(assigned)}</strong>
              <small>{preview && incomeMinor ? `${percentageAssigned.toFixed(1)}% of planned income` : "Preview your allocation plan"}</small>
              <div className="track"><i style={{ width: `${percentageAssigned}%` }} /></div>
            </article>
            <article className="stat">
              <span>Left unassigned</span>
              <strong className={preview && remaining < 0 ? "red" : "green"}>{money(remaining)}</strong>
              <small>{preview ? "Available after allocations" : "Will update after preview"}</small>
            </article>
          </div>

          <div className="section-title" id="allocations">
            <div><p className="eyebrow">YOUR MONEY PLAN</p><h2>Allocation breakdown</h2><p className="muted">See where your income is intended to go.</p></div>
            <button className="text-action" onClick={() => setShowRuleForm(value => !value)}>＋ Add a rule</button>
          </div>

          <div className="columns">
            <article className="panel">
              <div className="panel-heading"><b>Allocation rules</b><span>{rules.length} RULE{rules.length === 1 ? "" : "S"}</span></div>
              {rules.length === 0 ? (
                <div className="empty compact"><span>＋</span><div><b>Start with your first rule</b><p>Add a savings goal, bill or person you support.</p></div></div>
              ) : rules.map(rule => (
                <div className="rule" key={rule.id}>
                  <span className="rule-icon">{rule.type === "PERCENTAGE" ? "％" : "◈"}</span>
                  <span className="rule-name"><b>{rule.name}</b><small>{rule.type === "FIXED" ? "Fixed amount" : "Percentage of income"}</small></span>
                  <span className="rule-value"><b>{formatRuleValue(rule)}</b><small>{rule.enabled ? "Active" : "Paused"}</small></span>
                  <button className="remove-rule" disabled={busy} onClick={() => void handleDeleteRule(rule)} aria-label={`Remove ${rule.name}`}>×</button>
                </div>
              ))}
              {preview && (
                <div className="total"><span>Total assigned</span><b>{money(preview.totalAllocatedMinor)}</b></div>
              )}
            </article>

            <article className="panel planner">
              <b>Try a different income</b>
              <p className="muted">Preview your rules before recording a demo deposit.</p>
              <label htmlFor="income">Income amount (NGN)</label>
              <div className="input-wrap"><span>₦</span><input id="income" type="number" min="1" step="0.01" value={income} onChange={event => { setIncome(event.target.value); setPreview(null); }} /></div>
              <div className="quick">{[300000, 500000, 600000, 1000000].map(value => <button key={value} onClick={() => { setIncome(String(value)); setPreview(null); }}>{value === 1000000 ? "₦1m" : `₦${value / 1000}k`}</button>)}</div>
              <button className="secondary full" disabled={busy || !incomeMinor} onClick={() => void refreshPreview()}>{busy ? "Please wait…" : "Preview allocations"}</button>
              <div className="notice"><b>✦ &nbsp; Payment and allocation boundary.</b><p>Flutterwave checkout collects an incoming payment to the merchant account. PaySplit records an allocation plan; it does not split existing salary payments or send downstream bank transfers. Demo deposits remain simulated.</p></div>
              <button className="primary full" disabled={busy || !incomeMinor} onClick={() => void handleFlutterwavePayment()}>{busy ? "Connecting…" : "Pay with Flutterwave"}</button>
              <button className="secondary full" disabled={busy || !incomeMinor || !preview} onClick={() => void handleSimulateDeposit()}>{busy ? "Processing…" : "＋ Record demo deposit"}</button>
            </article>
          </div>

          {showRuleForm && (
            <article className="panel rule-form-panel">
              <div className="panel-heading"><b>Add an allocation rule</b><button className="close-form" onClick={() => setShowRuleForm(false)}>Close ×</button></div>
              <form className="rule-form" onSubmit={handleCreateRule}>
                <div><label htmlFor="ruleName">Destination name</label><input id="ruleName" required maxLength={100} placeholder="e.g. Emergency savings" value={ruleName} onChange={event => setRuleName(event.target.value)} /></div>
                <div><label htmlFor="ruleType">Rule type</label><select id="ruleType" value={ruleType} onChange={event => setRuleType(event.target.value as AllocationRuleType)}><option value="FIXED">Fixed amount</option><option value="PERCENTAGE">Percentage</option></select></div>
                <div><label htmlFor="ruleValue">{ruleType === "FIXED" ? "Amount (NGN)" : "Percentage (%)"}</label><input id="ruleValue" type="number" min="0.01" max={ruleType === "PERCENTAGE" ? "100" : undefined} step="0.01" required value={ruleValue} onChange={event => setRuleValue(event.target.value)} placeholder={ruleType === "FIXED" ? "50000" : "10"} /></div>
                <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save rule"}</button>
              </form>
              <p className="helper-text">Fixed amounts are stored in kobo. Percentages are stored in basis points and calculated against gross income.</p>
            </article>
          )}

          <div className="section-title activity-title" id="activity">
            <div><p className="eyebrow">STAY IN THE KNOW</p><h2>Recent activity</h2></div>
            <span className="muted">{deposits.length} DEMO DEPOSIT{deposits.length === 1 ? "" : "S"}</span>
          </div>
          {deposits.length === 0 ? (
            <div className="empty"><span>◷</span><div><b>Your activity will appear here</b><p>Record a demo deposit to see its allocation history.</p></div></div>
          ) : (
            <div className="panel activity-list">
              {deposits.slice(0, 6).map(deposit => (
                <div className="activity-row" key={deposit.id}>
                  <span className="activity-icon">↓</span>
                  <div className="activity-description"><b>Demo income recorded</b><small>{formatDate(deposit.receivedAt)} · {deposit.allocations.length} allocation(s)</small></div>
                  <div className="activity-amount"><b>{money(deposit.amountMinor)}</b><small>{deposit.status}</small></div>
                </div>
              ))}
            </div>
          )}

          <footer>© 2026 PaySplit <span>Built for intentional money habits.</span><span>Simulation · No real money movement</span></footer>
        </div>
      </section>
    </main>
  );
}
