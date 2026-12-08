"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AllocationRule, previewAllocations } from "@paysplit/shared";

type Rule = AllocationRule & { detail?: string };
type Deposit = { id: string; reference: string; income: number; total: number; remaining: number; status: string; createdAt: string; allocations: { id: string; name: string; amount: number }[] };

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
const starterRules: Rule[] = [
  { id: "demo-savings", name: "Savings", detail: "Emergency fund", method: "fixed", value: 12_000_000, priority: 1, enabled: true },
  { id: "demo-rent", name: "Rent", detail: "Monthly housing", method: "fixed", value: 15_000_000, priority: 2, enabled: true },
  { id: "demo-family", name: "Family support", detail: "People who matter", method: "fixed", value: 5_000_000, priority: 3, enabled: true },
  { id: "demo-giving", name: "Giving", detail: "Percentage allocation", method: "percentage", value: 10, priority: 4, enabled: true },
];
const money = (kobo: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(kobo / 100);
const icons = ["◈", "⌂", "♡", "✳", "◎", "↗"];

export default function Home() {
  const [income, setIncome] = useState(600000);
  const [rules, setRules] = useState<Rule[]>(starterRules);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [apiReady, setApiReady] = useState(false);
  const [message, setMessage] = useState("");
  const [ruleName, setRuleName] = useState("");
  const [ruleValue, setRuleValue] = useState("5");
  const [ruleMethod, setRuleMethod] = useState<"fixed" | "percentage">("fixed");
  const [busy, setBusy] = useState(false);

  async function loadData() {
    try {
      const [ruleResponse, depositResponse] = await Promise.all([fetch(`${API}/rules`), fetch(`${API}/deposits`)]);
      if (!ruleResponse.ok || !depositResponse.ok) throw new Error("API unavailable");
      setRules(await ruleResponse.json());
      setDeposits(await depositResponse.json());
      setApiReady(true);
    } catch {
      setApiReady(false);
    }
  }
  useEffect(() => { void loadData(); }, []);

  const previewResult = useMemo(() => {
    try { return { ok: true as const, value: previewAllocations(Math.round(income * 100), rules) }; }
    catch (error) { return { ok: false as const, error: error instanceof Error ? error.message : "Unable to calculate this plan." }; }
  }, [income, rules]);
  const valid = previewResult.ok;
  const assigned = previewResult.ok ? previewResult.value.totalAllocated : 0;
  const remaining = previewResult.ok ? previewResult.value.remaining : 0;

  async function addRule(event: FormEvent) {
    event.preventDefault();
    const numericValue = Number(ruleValue);
    if (!ruleName.trim() || !Number.isFinite(numericValue) || numericValue <= 0) return;
    const payload = { name: ruleName.trim(), detail: "Personal allocation", method: ruleMethod, value: ruleMethod === "fixed" ? Math.round(numericValue * 100) : numericValue, priority: rules.length + 1, enabled: true };
    setBusy(true); setMessage("");
    try {
      if (apiReady) {
        const response = await fetch(`${API}/rules`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!response.ok) throw new Error((await response.json()).message ?? "Could not save rule");
        await loadData();
      } else {
        setRules((current) => [...current, { ...payload, id: crypto.randomUUID() }]);
      }
      setRuleName(""); setMessage("Allocation rule added.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save rule."); }
    finally { setBusy(false); }
  }

  async function removeRule(id: string) {
    setMessage("");
    try {
      if (apiReady) {
        const response = await fetch(`${API}/rules/${id}`, { method: "DELETE" });
        if (!response.ok) throw new Error("Could not remove rule");
        await loadData();
      } else setRules((current) => current.filter((rule) => rule.id !== id));
      setMessage("Allocation rule removed.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not remove rule."); }
  }

  async function simulateDeposit() {
    if (!valid) return;
    setBusy(true); setMessage("");
    try {
      if (!apiReady) throw new Error("Start the API and connect PostgreSQL to record a deposit. Your preview still works offline.");
      const response = await fetch(`${API}/deposits/simulate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ income: Math.round(income * 100), reference: `demo-${crypto.randomUUID()}` }) });
      if (!response.ok) throw new Error((await response.json()).message ?? "Could not record simulated deposit");
      await loadData();
      setMessage("Simulated deposit recorded. No money was moved.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not record deposit."); }
    finally { setBusy(false); }
  }

  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-icon">P</span> paysplit</a>
      <p className="side-label">WORKSPACE</p>
      <a className="nav-link active" href="#">▦ &nbsp; Overview</a>
      <a className="nav-link" href="#allocations">⇄ &nbsp; Allocations</a>
      <a className="nav-link" href="#activity">◷ &nbsp; Activity</a>
      <div className="side-bottom"><div className="tip"><b>Make payday count.</b><p>Your money, with a plan for every naira.</p></div>
        <div className="user"><span className="avatar">RB</span><span><b>Personal workspace</b><small>{apiReady ? "Database connected" : "Local preview"}</small></span></div>
      </div>
    </aside>
    <section className="main">
      <header className="topbar"><span>Workspace <i>/</i> Overview</span><span className="demo">● {apiReady ? "DATABASE CONNECTED" : "DEMO MODE"}</span></header>
      <div className="content">
        <div className="welcome"><div><p className="eyebrow">YOUR PERSONAL FINANCE WORKSPACE</p><h1>Your money, <em>in good hands.</em></h1><p className="muted">A clearer plan for every payday starts here.</p></div>
          <button className="primary" onClick={() => document.getElementById("income")?.focus()}>＋ Plan a deposit</button></div>
        <div className="stats">
          <article className="stat dark"><span>Planned monthly income</span><strong>{money(income * 100)}</strong><small>Illustrative amount · NGN</small></article>
          <article className="stat"><span>Assigned to your goals</span><strong>{money(assigned)}</strong><small>{income > 0 && valid ? Math.round(assigned / (income * 100) * 100) + "% of planned income" : "Review your rules"}</small><div className="track"><i style={{ width: Math.min(100, Math.max(0, assigned / Math.max(1, income * 100) * 100)) + "%" }} /></div></article>
          <article className="stat"><span>Left unassigned</span><strong className={valid ? "green" : "red"}>{money(remaining)}</strong><small>{valid ? "Available after allocations" : "Review allocation rules"}</small></article>
        </div>
        <div className="section-title" id="allocations"><div><p className="eyebrow">YOUR MONEY PLAN</p><h2>Allocation breakdown</h2><p className="muted">Create rules and preview how each deposit would be divided.</p></div><span className="green-text">{rules.filter(r => r.enabled).length} active rules ↗</span></div>
        <div className="columns">
          <article className="panel"><div className="panel-heading"><b>Allocation rules</b><span>{rules.length} RULES</span></div>
            {rules.map((rule, index) => {
              const line = previewResult.ok ? previewResult.value.allocations.find((item) => item.ruleId === rule.id) : undefined;
              return <div className="rule" key={rule.id}><span className="rule-icon">{icons[index % icons.length]}</span><span className="rule-name"><b>{rule.name}</b><small>{rule.detail || (rule.enabled ? "Active allocation" : "Disabled")}</small></span><span className="rule-value"><b>{money(line?.amount ?? 0)}</b><small>{rule.method === "fixed" ? "Fixed amount" : `${rule.value}% of income`}</small></span><button aria-label={`Remove ${rule.name}`} className="remove-rule" onClick={() => void removeRule(rule.id)}>×</button></div>;
            })}
            <div className="total"><span>Total assigned</span><b>{money(assigned)}</b></div>
            {!valid && <p className="error" role="alert">{!previewResult.ok ? previewResult.error : "Your allocations exceed income."}</p>}
          </article>
          <article className="panel planner"><b>Plan an income</b><p className="muted">Preview updates instantly. Amounts are in naira.</p>
            <label htmlFor="income">Monthly income (NGN)</label><div className="input-wrap"><span>₦</span><input id="income" type="number" min="1" value={income} onChange={event => setIncome(Math.max(0, Number(event.target.value)))} /></div>
            <div className="quick">{[300000, 500000, 600000, 1000000].map(value => <button key={value} onClick={() => setIncome(value)}>{value === 1000000 ? "₦1m" : "₦" + value / 1000 + "k"}</button>)}</div>
            <div className="notice"><b>✦ &nbsp; Preview before payday.</b><p>PaySplit calculates your plan before any money movement. Simulated deposits only create a record; they never initiate transfers.</p></div>
            <button className="primary full" disabled={!valid || busy || !apiReady} onClick={() => void simulateDeposit()}>{busy ? "Recording…" : "Record simulated deposit →"}</button>
            {!apiReady && <small className="muted">Connect the API and PostgreSQL to save rules and deposit history.</small>}
          </article>
        </div>
        <div className="section-title"><div><p className="eyebrow">MAKE IT YOURS</p><h2>Add an allocation rule</h2></div></div>
        <form className="panel rule-form" onSubmit={addRule}>
          <label>Allocation name<input required value={ruleName} onChange={e => setRuleName(e.target.value)} placeholder="e.g. School fees" /></label>
          <label>Rule type<select value={ruleMethod} onChange={e => setRuleMethod(e.target.value as "fixed" | "percentage")}><option value="fixed">Fixed amount (NGN)</option><option value="percentage">Percentage of income</option></select></label>
          <label>{ruleMethod === "fixed" ? "Amount (NGN)" : "Percentage (%)"}<input required min="0.01" step="0.01" type="number" value={ruleValue} onChange={e => setRuleValue(e.target.value)} /></label>
          <button className="primary" disabled={busy}>＋ Add rule</button>
        </form>
        {message && <p className="status-message" role="status">{message}</p>}
        <div className="section-title activity-title" id="activity"><div><p className="eyebrow">STAY IN THE KNOW</p><h2>Recent activity</h2></div><span className="muted">{deposits.length} RECORDED</span></div>
        {deposits.length ? <div className="panel">{deposits.map(deposit => <div className="rule" key={deposit.id}><span className="rule-icon">◷</span><span className="rule-name"><b>Simulated deposit</b><small>{deposit.reference} · {new Date(deposit.createdAt).toLocaleString()}</small></span><span className="rule-value"><b>{money(deposit.income)}</b><small>{deposit.status}</small></span></div>)}</div> : <div className="empty"><span>◷</span><div><b>Your activity will appear here</b><p>Record a simulated deposit to see its allocation history.</p></div></div>}
        <footer>© 2026 PaySplit <span>Built for intentional money habits.</span><span>Demo · No real money movement</span></footer>
      </div>
    </section>
  </main>;
}
