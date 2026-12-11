"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, Download, Split, Wallet } from "lucide-react";
import { ApiError, Deposit, Transfer, AllocationRule, WalletAccount, SalaryCycle, getDeposits, getTransfers, getRules, getWallets, getSalaryCycles, downloadWalletStatement, downloadWalletStatementPdf } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(minor / 100);
const successful = (status: string) => status.toUpperCase().includes("SUCCESS");

export default function AnalyticsPage() {
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [wallets, setWallets] = useState<WalletAccount[]>([]);
  const [cycles, setCycles] = useState<SalaryCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [from, setFrom] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!getAccessToken()) return;
    let active = true;
    Promise.all([getDeposits(), getTransfers(), getRules(), getWallets(), getSalaryCycles()])
      .then(([d, t, r, w, c]) => { if (active) { setDeposits(d); setTransfers(t); setRules(r); setWallets(w); setCycles(c); } })
      .catch(cause => { if (!active) return; if (cause instanceof ApiError && cause.status === 401) clearAccessToken(); setError(cause instanceof Error ? cause.message : "Unable to load analytics."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const verified = deposits.filter(d => d.source !== "SIMULATED" && successful(d.status));
  const paid = transfers.filter(t => successful(t.status));
  const income = verified.reduce((sum, d) => sum + d.amountMinor, 0);
  const allocated = verified.reduce((sum, d) => sum + d.totalAllocatedMinor, 0);
  const payouts = paid.reduce((sum, t) => sum + t.amountMinor, 0);
  const balance = wallets.reduce((sum, w) => sum + w.balanceMinor, 0);
  const activeRules = rules.filter(r => r.enabled);
  const monthly = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (5 - i));
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    const inValue = verified.filter(d => { const t = new Date(d.receivedAt); return t >= start && t < end; }).reduce((s, d) => s + d.amountMinor, 0);
    const outValue = paid.filter(t => { const d = new Date(t.createdAt); return d >= start && d < end; }).reduce((s, t) => s + t.amountMinor, 0);
    return { label: new Intl.DateTimeFormat("en-NG", { month: "short" }).format(date), inValue, outValue };
  }), [verified, paid]);
  const max = Math.max(1, ...monthly.flatMap(m => [m.inValue, m.outValue]));

  async function exportStatement() {
    if (!from || !to || from > to) { setError("Choose a valid statement date range."); return; }
    setError(""); setExporting(true);
    try { await downloadWalletStatement(from, to); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to export statement."); }
    finally { setExporting(false); }
  }

  return <WorkspaceShell>
    <PageHeading eyebrow="FINANCIAL INSIGHTS" title="Analytics" description="A view of verified income, completed payouts, wallet balances and salary-cycle activity." action={<Link className="secondary linkbutton" href="/transactions">View ledger <ArrowUpRight size={15}/></Link>}/>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="stats" style={{ marginTop: 20 }}>
      <article className="card stat"><small>VERIFIED INFLOW</small><strong>{loading ? "—" : money(income)}</strong><span><ArrowDownToLine size={14}/> Confirmed deposits only</span></article>
      <article className="stat-card"><small>ALLOCATED FROM INCOME</small><strong>{loading ? "—" : money(allocated)}</strong><span><Split size={14}/> Recorded deposit allocations</span></article>
      <article className="stat-card"><small>SUCCESSFUL PAYOUTS</small><strong>{loading ? "—" : money(payouts)}</strong><span><ArrowUpRight size={14}/> Completed transfer records</span></article>
      <article className="stat-card"><small>WALLET BALANCES</small><strong>{loading ? "—" : money(balance)}</strong><span><Wallet size={14}/> Current API-reported balances</span></article>
    </div>
    <div className="dashboard-grid" style={{ marginTop: 18 }}>
      <section className="card dashboard-chart-card">
        <div className="sectiontitle"><div><h3>Income and payouts</h3><p className="hint">Last six calendar months · successful records only.</p></div></div>
        {loading ? <div className="empty">Loading financial history…</div> : monthly.every(m => !m.inValue && !m.outValue) ? <div className="empty">No verified income or completed payouts to chart yet.</div> : <>
          <div className="cashflow-legend"><span><i className="cashflow-in"/> Verified income</span><span><i className="cashflow-out"/> Successful payouts</span></div>
          <div className="cashflow-chart" role="img" aria-label="Monthly verified income and successful payouts">
            {monthly.map((m, i) => <div className="cashflow-month" key={m.label + i}><div className="cashflow-bars"><span className="cashflow-bar incoming" title={money(m.inValue)} style={{ height: `${Math.max(m.inValue ? 3 : 0, m.inValue / max * 100)}%` }}/><span className="cashflow-bar outgoing" title={money(m.outValue)} style={{ height: `${Math.max(m.outValue ? 3 : 0, m.outValue / max * 100)}%` }}/></div><small>{m.label}</small></div>)}
          </div>
          <div className="cashflow-scale"><span>{money(max)}</span><span>NGN</span></div>
        </>}
      </section>
      <section className="card">
        <div className="sectiontitle"><h3>Allocation plan</h3><Link href="/allocations">Manage rules</Link></div>
        <div className="partition-summary"><div className="partition-count"><b>{activeRules.length}</b><small>Active rules</small></div><div><b>{activeRules.length ? "Rules enabled" : "No active rules"}</b><p>{rules.length} rules configured in total.</p></div></div>
        {activeRules.slice(0, 5).map(r => <div className="partition-rule" key={r.id}><span>{r.name}</span><b>{r.type === "FIXED" ? money(r.value) : `${(r.value / 100).toFixed(2)}%`}</b></div>)}
        {!activeRules.length && <div className="empty">Create a rule to define how incoming funds should be allocated.</div>}
      </section>
    </div>
    <section className="card" style={{ marginTop: 18 }}>
      <div className="sectiontitle"><div><h3>Salary-cycle history</h3><p className="hint">Cycle records returned by the backend.</p></div><Link href="/salary">Salary schedule</Link></div>
      {loading ? <div className="empty">Loading salary cycles…</div> : cycles.length ? <div className="tablewrap"><table><thead><tr><th>Cycle date</th><th>Type</th><th>Amount</th><th>Allocated</th><th>Remaining</th><th>Status</th></tr></thead><tbody>{cycles.slice(0, 10).map(c => <tr key={c.id}><td>{c.cycleDate}</td><td>{c.executionType === "MANUAL" ? "Manual" : "Verified deposit"}</td><td>{money(c.amountMinor)}</td><td>{money(c.allocatedMinor)}</td><td>{money(c.remainingMinor)}</td><td>{c.status}</td></tr>)}</tbody></table></div> : <div className="empty">No salary cycles have been recorded yet.</div>}
    </section>
    <section className="card" style={{ marginTop: 18 }}>
      <div className="sectiontitle"><div><h3>Export wallet statement</h3><p className="hint">Download the backend-generated CSV for a date range of up to 366 days.</p></div><Download size={18}/></div>
      <div className="tworow"><label>From<input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" value={to} min={from} onChange={e=>setTo(e.target.value)}/></label></div>
      <div className="actions">
        <button className="primary" disabled={exporting || exportingPdf || !from || !to} onClick={() => void exportStatement()}>{exporting ? "Preparing…" : "Download CSV statement"}</button>
        <button className="secondary" disabled={exporting || exportingPdf || !from || !to} onClick={async () => {
          if (from > to) { setError("Choose a valid statement date range."); return; }
          setError(""); setExportingPdf(true);
          try { await downloadWalletStatementPdf(from, to); }
          catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to export PDF statement."); }
          finally { setExportingPdf(false); }
        }}>{exportingPdf ? "Preparing PDF…" : "Download PDF statement"}</button>
      </div>
    </section>
    <p className="hint" style={{ marginTop: 14 }}>Analytics excludes simulated deposits from income totals. Pending or failed transfers are not counted as completed payouts. Figures are derived from the available ledger APIs, not forecasts or guaranteed future salary.</p>
  </WorkspaceShell>;
}
