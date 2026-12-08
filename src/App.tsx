import { useMemo, useState } from "react";

type Rule = { id: string; name: string; detail: string; kind: "fixed" | "percentage"; value: number; icon: string };
const initialRules: Rule[] = [
  { id: "savings", name: "Savings", detail: "Emergency fund", kind: "fixed", value: 120000, icon: "◈" },
  { id: "rent", name: "Rent", detail: "Monthly housing", kind: "fixed", value: 150000, icon: "⌂" },
  { id: "family", name: "Family support", detail: "People who matter", kind: "fixed", value: 50000, icon: "♡" },
  { id: "giving", name: "Giving", detail: "Percentage allocation", kind: "percentage", value: 10, icon: "✳" },
];
const money = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);

export default function App() {
  const [income, setIncome] = useState(600000);
  const rules = initialRules;
  const allocations = useMemo(() => rules.map(r => ({ ...r, amount: r.kind === "percentage" ? Math.round(income * r.value / 100) : r.value })), [income]);
  const assigned = allocations.reduce((sum, r) => sum + r.amount, 0);
  const remaining = income - assigned;
  const valid = income > 0 && remaining >= 0;
  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-icon">P</span> paysplit</a>
      <p className="side-label">WORKSPACE</p>
      <a className="nav-link active" href="#overview">▦ &nbsp; Overview</a><a className="nav-link" href="#allocations">⇄ &nbsp; Allocations</a><a className="nav-link" href="#activity">◷ &nbsp; Activity</a>
      <div className="side-bottom"><div className="tip"><b>Make payday count.</b><p>Your money, with a plan for every naira.</p></div><div className="user"><span className="avatar">PS</span><span><b>PaySplit account</b><small>Demo workspace</small></span></div></div>
    </aside>
    <section className="main" id="overview">
      <header className="topbar"><span>Workspace <i>/</i> Overview</span><span className="demo">● DEMO MODE</span></header>
      <div className="content">
        <div className="welcome"><div><p className="eyebrow">YOUR PERSONAL FINANCE WORKSPACE</p><h1>Your money, <em>in good hands.</em></h1><p className="muted">A clearer plan for every payday starts here.</p></div><button className="primary" onClick={() => document.getElementById("income")?.focus()}>＋ Plan a deposit</button></div>
        <div className="stats">
          <article className="stat dark"><span>Planned monthly income</span><strong>{money(income)}</strong><small>Illustrative amount · NGN</small></article>
          <article className="stat"><span>Assigned to your goals</span><strong>{money(assigned)}</strong><small>{income > 0 ? Math.round(assigned / income * 100) + "% of planned income" : "Enter income"}</small><div className="track"><i style={{width: Math.min(100, Math.max(0, assigned / Math.max(1, income) * 100)) + "%"}} /></div></article>
          <article className="stat"><span>Left unassigned</span><strong className={valid ? "green" : "red"}>{money(remaining)}</strong><small>{valid ? "Available after allocations" : "Allocations exceed income"}</small></article>
        </div>
        <div className="section-title" id="allocations"><div><p className="eyebrow">YOUR MONEY PLAN</p><h2>Allocation breakdown</h2><p className="muted">See where your income is intended to go.</p></div><span className="green-text">{rules.length} active rules ↗</span></div>
        <div className="columns">
          <article className="panel"><div className="panel-heading"><b>Monthly allocations</b><span>{rules.length} RULES</span></div>
            {allocations.map(r => <div className="rule" key={r.id}><span className="rule-icon">{r.icon}</span><span className="rule-name"><b>{r.name}</b><small>{r.detail}</small></span><span className="rule-value"><b>{money(r.amount)}</b><small>{r.kind === "fixed" ? "Fixed amount" : r.value + "% of income"}</small></span></div>)}
            <div className="total"><span>Total assigned</span><b>{money(assigned)}</b></div>{!valid && <p className="error" role="alert">Your allocations exceed the planned income. Adjust your rules.</p>}
          </article>
          <article className="panel planner"><b>Try a different income</b><p className="muted">Preview updates instantly.</p><label htmlFor="income">Monthly income (NGN)</label><div className="input-wrap"><span>₦</span><input id="income" type="number" min="1" value={income} onChange={e => setIncome(Math.max(0, Number(e.target.value)))} /></div>
            <div className="quick">{[300000,500000,600000,1000000].map(v => <button key={v} onClick={() => setIncome(v)}>{v === 1000000 ? "₦1m" : "₦" + v/1000 + "k"}</button>)}</div>
            <div className="notice"><b>✦ &nbsp; Preview, don't guess.</b><p>PaySplit calculates your plan before any money movement. This demo does not initiate real transfers.</p></div><button className="primary full" disabled={!valid}>Review allocation →</button>
          </article>
        </div>
        <div className="section-title activity-title" id="activity"><div><p className="eyebrow">STAY IN THE KNOW</p><h2>Recent activity</h2></div><span className="muted">COMING IN A FUTURE PHASE</span></div>
        <div className="empty"><span>◷</span><div><b>Your activity will appear here</b><p>Connect the API to record and inspect allocation history.</p></div></div>
        <footer>© 2026 PaySplit <span>Built for intentional money habits.</span><span>Prototype · No real money movement</span></footer>
      </div>
    </section>
  </main>;
}
