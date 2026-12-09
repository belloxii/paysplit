"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, Deposit, getDeposits, simulateDeposit } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);
const date = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export default function DepositsPage() {
  const router = useRouter();
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [amount, setAmount] = useState("600000");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getDeposits().then(data => { if (active) setDeposits(data); }).catch(cause => {
      if (!active) return;
      if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
      else setError(cause instanceof Error ? cause.message : "Unable to load deposits.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const naira = Number(amount);
    if (!Number.isFinite(naira) || naira <= 0 || naira > 100000000) { setError("Enter a valid amount."); return; }
    setBusy(true);
    try {
      const deposit = await simulateDeposit(Math.round(naira * 100), crypto.randomUUID());
      setDeposits(current => [deposit, ...current]);
      setNotice("Simulation recorded. This is not a Flutterwave payment and no money was moved.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to record the simulation."); }
    finally { setBusy(false); }
  }

  return <WorkspaceShell>
    <PageHeading eyebrow="ADD MONEY" title="Deposits" description="Review recorded deposits or create a clearly labelled simulation while provider checkout is being integrated."/>
    {(error || notice) && <p className={error ? "error" : "feedback success-feedback"} role="status">{error || notice}</p>}
    <div className="twocol" style={{ marginTop: 24 }}>
      <section className="card"><div className="panel-heading"><b>Record a test deposit</b><span>SIMULATION ONLY</span></div>
        <form onSubmit={submit}><label htmlFor="deposit-amount">Amount (NGN)</label><div className="input-wrap"><span>₦</span><input id="deposit-amount" type="number" min="1" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} /></div><button className="primary full" disabled={busy}>{busy ? "Recording…" : "Record simulated deposit"}</button></form>
        <div className="notice"><b>Sandbox status</b><p>The current API stores a simulated deposit and allocation record. Flutterwave checkout, verification and webhook processing have not yet been connected.</p></div>
      </section>
      <section className="card"><div className="panel-heading"><b>Recent deposits</b><span>{deposits.length} RECORDS</span></div>
        {loading ? <p className="muted">Loading deposits…</p> : deposits.length === 0 ? <div className="empty"><span>↓</span><div><b>No deposits recorded</b><p>Recorded test deposits will appear here.</p></div></div> : deposits.slice(0, 8).map(item => <div className="rule" key={item.id}><span className="rule-icon">↓</span><span className="rule-name"><b>{money(item.amountMinor)}</b><small>{date(item.receivedAt)} · {item.source}</small></span><span className="rule-value"><b>{item.status}</b><small>{money(item.totalAllocatedMinor)} allocated</small></span></div>)}
      </section>
    </div>
  </WorkspaceShell>;
}
