"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, Deposit, getDeposits } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);

export default function TransactionsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getDeposits().then(data => { if (active) setRows(data); }).catch(cause => {
      if (!active) return;
      if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
      else setError(cause instanceof Error ? cause.message : "Unable to load activity.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);
  return <WorkspaceShell>
    <div className="welcome"><div><p className="eyebrow">ACCOUNT ACTIVITY</p><h1>Transaction <em>history.</em></h1><p className="muted">A record of deposits and allocation outcomes returned by the API.</p></div></div>
    {error && <p className="error" role="alert">{error}</p>}
    <section className="panel" style={{ marginTop: 24 }}>
      <div className="panel-heading"><b>Deposit ledger</b><span>{rows.length} EVENTS</span></div>
      {loading ? <p className="muted">Loading transactions…</p> : rows.length === 0 ? <div className="empty"><span>◷</span><div><b>No activity yet</b><p>Your recorded deposits will be listed here.</p></div></div> : <div className="tablewrap"><table><thead><tr><th>Reference</th><th>Source</th><th>Date</th><th>Amount</th><th>Allocated</th><th>Remainder</th><th>Status</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><b>{row.id.slice(0, 8)}</b></td><td>{row.source}</td><td>{new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(row.receivedAt))}</td><td>{money(row.amountMinor)}</td><td>{money(row.totalAllocatedMinor)}</td><td>{money(row.remainingMinor)}</td><td><span className="badge pending">{row.status}</span></td></tr>)}</tbody></table></div>}
      <p className="helper-text">This is not yet a unified ledger: the current backend only exposes simulated deposits and their allocation entries. Beneficiary transfers and wallet movements are not available.</p>
    </section>
  </WorkspaceShell>;
}
