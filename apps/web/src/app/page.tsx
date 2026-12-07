"use client";

import { useMemo, useState } from "react";

const rules = [
  { name: "Savings", detail: "Emergency fund", kind: "Fixed amount", value: 120000, icon: "◈" },
  { name: "Rent", detail: "Monthly housing", kind: "Fixed amount", value: 150000, icon: "⌂" },
  { name: "Family support", detail: "People who matter", kind: "Fixed amount", value: 50000, icon: "♡" },
  { name: "Giving", detail: "Percentage allocation", kind: "10% of income", value: 10, icon: "✳" }
];

const money = (value: number) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", maximumFractionDigits: 0
}).format(value);

export default function Home() {
  const [income, setIncome] = useState(600000);
  const amounts = useMemo(() => rules.map((rule, index) =>
    index === 3 ? Math.round(income * rule.value / 100) : rule.value
  ), [income]);
  const assigned = amounts.reduce((sum, amount) => sum + amount, 0);
  const remaining = income - assigned;
  const valid = income > 0 && remaining >= 0;

  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-icon">P</span> paysplit</a>
      <p className="side-label">WORKSPACE</p>
      <a className="nav-link active" href="#">▦ &nbsp; Overview</a>
      <a className="nav-link" href="#allocations">⇄ &nbsp; Allocations</a>
      <a className="nav-link" href="#activity">◷ &nbsp; Activity</a>
      <div className="side-bottom">
        <div className="tip"><b>Make payday count.</b><p>Your money, with a plan for every naira.</p></div>
        <div className="user"><span className="avatar">RB</span><span><b>Ridwan Bello</b><small>Personal account</small></span></div>
      </div>
    </aside>
    <section className="main">
      <header className="topbar"><span>Workspace <i>/</i> Overview</span><span className="demo">● DEMO MODE</span></header>
      <div className="content">
        <div className="welcome">
          <div><p className="eyebrow">MONDAY, DECEMBER 7, 2026</p><h1>Your money, <em>in good hands.</em></h1><p className="muted">A clearer plan for every payday starts here.</p></div>
          <button className="primary" onClick={() => document.getElementById("income")?.focus()}>＋ Plan a deposit</button>
        </div>
        <div className="stats">
          <article className="stat dark"><span>Planned monthly income</span><strong>{money(income)}</strong><small>Illustrative amount · NGN</small></article>
          <article className="stat"><span>Assigned to your goals</span><strong>{money(assigned)}</strong><small>{income > 0 ? Math.round(assigned / income * 100) + "% of planned income" : "Enter income"}</small><div className="track"><i style={{width: Math.min(100, Math.max(0, assigned / Math.max(1, income) * 100)) + "%"}} /></div></article>
          <article className="stat"><span>Left unassigned</span><strong className={valid ? "green" : "red"}>{money(remaining)}</strong><small>{valid ? "Available after allocations" : "Allocations exceed income"}</small></article>
        </div>
        <div className="section-title" id="allocations"><div><p className="eyebrow">YOUR MONEY PLAN</p><h2>Allocation breakdown</h2><p className="muted">See where your income is intended to go.</p></div><span className="green-text">4 active rules ↗</span></div>
        <div className="columns">
          <article className="panel">
            <div className="panel-heading"><b>Monthly allocations</b><span>4 RULES</span></div>
            {rules.map((rule, index) => <div className="rule" key={rule.name}><span className="rule-icon">{rule.icon}</span><span className="rule-name"><b>{rule.name}</b><small>{rule.detail}</small></span><span className="rule-value"><b>{money(amounts[index])}</b><small>{rule.kind}</small></span></div>)}
            <div className="total"><span>Total assigned</span><b>{money(assigned)}</b></div>
            {!valid && <p className="error" role="alert">Your allocations exceed the planned income. Adjust your rules.</p>}
          </article>
          <article className="panel planner">
            <b>Try a different income</b><p className="muted">Preview updates instantly.</p>
            <label htmlFor="income">Monthly income (NGN)</label>
            <div className="input-wrap"><span>₦</span><input id="income" type="number" min="1" value={income} onChange={event => setIncome(Math.max(0, Number(event.target.value)))} /></div>
            <div className="quick">{[300000, 500000, 600000, 1000000].map(value => <button key={value} onClick={() => setIncome(value)}>{value === 1000000 ? "₦1m" : "₦" + value / 1000 + "k"}</button>)}</div>
            <div className="notice"><b>✦ &nbsp; Preview, don't guess.</b><p>PaySplit calculates your plan before any money movement. This demo does not initiate real transfers.</p></div>
            <button className="primary full" disabled={!valid}>Review allocation →</button>
          </article>
        </div>
        <div className="section-title activity-title" id="activity"><div><p className="eyebrow">STAY IN THE KNOW</p><h2>Recent activity</h2></div><span className="muted">COMING IN NEXT PHASE</span></div>
        <div className="empty"><span>◷</span><div><b>Your activity will appear here</b><p>Record a deposit to see its allocation history.</p></div></div>
        <footer>© 2026 PaySplit <span>Built for intentional money habits.</span><span>Prototype · No real money movement</span></footer>
      </div>
    </section>
  </main>;
}
