"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Target, WalletCards } from "lucide-react";
import { ApiError, AllocationRule, SavingsWallet, WalletActivity, getRules, getSavingsWalletActivity, getSavingsWallets } from "../../../lib/api";
import { clearAccessToken, getAccessToken } from "../../../lib/auth";
import { WorkspaceShell } from "../../../components/ui/workspace-shell";
import { PageHeading } from "../../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export default function WalletDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [wallet, setWallet] = useState<SavingsWallet | null>(null);
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [activity, setActivity] = useState<WalletActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    Promise.all([getSavingsWallets(), getRules()])
      .then(async ([walletData, ruleData]) => {
        const selected = walletData.find(item => item.id === params.id) ?? null;
        if (!active) return;
        setWallet(selected);
        setRules(ruleData);
        if (!selected) return;
        const entries = await getSavingsWalletActivity(selected.id);
        if (active) setActivity(entries);
      })
      .catch(cause => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
        else setError(cause instanceof Error ? cause.message : "Unable to load wallet details.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id, router]);

  const linkedRules = rules.filter(rule => rule.destinationType === "WALLET" && rule.destinationReference === params.id);
  const progress = wallet?.targetMinor ? Math.min(100, wallet.balanceMinor / wallet.targetMinor * 100) : null;

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="SAVINGS DESTINATION" title={loading ? "Wallet details" : wallet?.name ?? "Wallet not found"} description={wallet?.description ?? "Review this savings wallet, its linked rules and recorded ledger activity."} action={<Link className="secondary linkbutton" href="/wallets"><ArrowLeft size={15}/> All wallets</Link>}/>
      {error && <p className="error" role="alert">{error}</p>}
      {loading ? <div className="card empty">Loading wallet details…</div> : !wallet ? <section className="card empty"><WalletCards size={25}/><b>Wallet not found</b><p>This wallet may have been archived or is no longer available.</p><Link className="primary linkbutton" href="/wallets">Return to wallets</Link></section> : <>
        <section className="wallet-detail-hero card">
          <div className="wallet-detail-heading"><span className="wallet-detail-icon"><WalletCards size={22}/></span><div><small>{wallet.category.replaceAll("_", " ")}</small><h2>{wallet.name}</h2><p>Created {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(wallet.createdAt))}</p></div></div>
          <div className="wallet-detail-balance"><small>AVAILABLE IN THIS WALLET</small><strong>{money(wallet.balanceMinor)}</strong></div>
          {progress !== null && wallet.targetMinor !== null && <div className="wallet-target"><div><span><Target size={15}/> Savings target</span><b>{money(wallet.targetMinor)}</b></div><div className="destination-progress"><span style={{ width: `${progress}%` }}/></div><small>{progress.toFixed(1)}% of target reached</small></div>}
        </section>
        <div className="twocol" style={{ marginTop: 16 }}>
          <section className="card"><div className="sectiontitle"><h3>Linked split rules</h3><Link href="/allocations">Manage rules</Link></div>
            {linkedRules.length ? linkedRules.map(rule => <div className="allocation" key={rule.id}><i/><div className="allocationbody"><b>{rule.name}</b><small>{rule.type === "FIXED" ? "Fixed amount" : "Percentage"} · Priority {rule.priority + 1} · {rule.enabled ? "Active" : "Disabled"}</small></div><strong>{rule.type === "FIXED" ? money(rule.value) : `${(rule.value / 100).toFixed(2)}%`}</strong></div>) : <div className="empty">No split rule is linked to this wallet yet. <Link href="/allocations">Create a rule</Link>.</div>}
          </section>
          <section className="card"><div className="sectiontitle"><h3>Wallet information</h3></div><div className="wallet-detail-meta"><span>Wallet category</span><b>{wallet.category}</b></div><div className="wallet-detail-meta"><span>Target amount</span><b>{wallet.targetMinor === null ? "No target set" : money(wallet.targetMinor)}</b></div><div className="wallet-detail-meta"><span>Currency</span><b>{wallet.currency}</b></div><div className="wallet-detail-meta"><span>Status</span><b>{wallet.archived ? "Archived" : "Active"}</b></div></section>
        </div>
        <section className="card" style={{ marginTop: 16 }}><div className="sectiontitle"><div><h3>Wallet activity</h3><p className="hint">Latest 100 ledger entries posted to this savings wallet.</p></div><Link href="/transactions">Full history <ArrowUpRight size={14}/></Link></div>
          {activity.length ? <div className="tablewrap"><table><thead><tr><th>Activity</th><th>Date</th><th>Reference</th><th>Amount</th><th>Entry</th></tr></thead><tbody>{activity.map(item => <tr key={item.id}><td><b>{item.description}</b></td><td>{dateLabel(item.createdAt)}</td><td>{item.referenceType.replaceAll("_", " ")}</td><td>{item.entryType === "CREDIT" ? "+" : "−"}{money(item.amountMinor)}</td><td><span className={item.entryType === "CREDIT" ? "badge success" : "badge pending"}>{item.entryType}</span></td></tr>)}</tbody></table></div> : <div className="empty">No ledger activity has been recorded for this wallet yet.</div>}
        </section>
        <p className="hint" style={{ marginTop: 14 }}>Ledger entries reflect recorded wallet movements. Simulated activity is not a completed bank transfer.</p>
      </>}
    </WorkspaceShell>
  );
}
