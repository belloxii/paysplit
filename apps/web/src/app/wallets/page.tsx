"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError, SavingsWallet, archiveSavingsWallet, createSavingsWallet, getSavingsWallets, updateSavingsWallet } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const categories: SavingsWallet["category"][] = ["GENERAL", "EMERGENCY", "RENT", "EDUCATION", "HEALTH", "TRAVEL", "FAMILY", "OTHER"];
const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);

export default function WalletsPage() {
  const router = useRouter();
  const [items, setItems] = useState<SavingsWallet[]>([]);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<SavingsWallet["category"]>("GENERAL");
  const [target, setTarget] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [successOpen, setSuccessOpen] = useState(false);

  async function refresh() { setItems(await getSavingsWallets()); }

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getSavingsWallets().then(data => { if (active) setItems(data); })
      .catch(cause => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
        else setLoadError(cause instanceof Error ? cause.message : "Unable to load savings wallets.");
      }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  function resetForm() { setEditing(null); setName(""); setCategory("GENERAL"); setTarget(""); setDescription(""); }

  function beginEdit(wallet: SavingsWallet) {
    setEditing(wallet.id); setName(wallet.name); setCategory(wallet.category);
    setTarget(wallet.targetMinor == null ? "" : String(wallet.targetMinor / 100));
    setDescription(wallet.description ?? ""); setFormError(""); setNotice("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFormError(""); setNotice("");
    const targetMinor = target.trim() ? Math.round(Number(target) * 100) : null;
    if (!name.trim()) { setFormError("Enter a wallet name."); return; }
    if (targetMinor !== null && (!Number.isSafeInteger(targetMinor) || targetMinor <= 0)) {
      setFormError("Enter a valid target greater than zero."); return;
    }
    setBusy(true);
    try {
      const input = { name: name.trim(), category, targetMinor, description: description.trim() || null };
      const wasEditing = Boolean(editing);
      if (wasEditing) await updateSavingsWallet(editing!, input); else await createSavingsWallet(input);
      await refresh(); resetForm(); setNotice(wasEditing ? "Savings wallet updated." : "Savings wallet created.");
      if (!wasEditing) setSuccessOpen(true);
    } catch (cause) { setFormError(cause instanceof Error ? cause.message : "Unable to save this wallet."); }
    finally { setBusy(false); }
  }

  async function archive(wallet: SavingsWallet) {
    if (!window.confirm(`Archive “${wallet.name}”? Its balance and history will be retained.`)) return;
    setBusy(true); setActionError(""); setNotice("");
    try { await archiveSavingsWallet(wallet.id); await refresh(); if (editing === wallet.id) resetForm(); setNotice("Wallet archived. Its financial history remains intact."); }
    catch (cause) { setActionError(cause instanceof Error ? cause.message : "Unable to archive this wallet."); }
    finally { setBusy(false); }
  }

  return <WorkspaceShell>
    <PageHeading eyebrow="SAVINGS DESTINATIONS" title="Savings wallets" description="Create named savings destinations, set optional targets and connect each wallet to one allocation rule." />
    {loadError && <p className="error" role="alert">{loadError}</p>}{notice && <p className="feedback success-feedback" role="status">{notice}</p>}
    <div className="twocol" style={{ marginTop: 24 }}>
      <section className="card">
        <div className="panel-heading"><b>{editing ? "Edit savings wallet" : "Create a savings wallet"}</b><span>NGN · KOBO</span></div>
        <form className="rule-form" style={{ gridTemplateColumns: "1fr" }} onSubmit={submit}>
          <div><label htmlFor="wallet-name">Wallet name</label><input id="wallet-name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="Emergency fund" /></div>
          <div><label htmlFor="wallet-category">Category</label><select id="wallet-category" value={category} onChange={e => setCategory(e.target.value as SavingsWallet["category"])}>{categories.map(item => <option key={item} value={item}>{item.charAt(0) + item.slice(1).toLowerCase()}</option>)}</select></div>
          <div><label htmlFor="wallet-target">Optional target (NGN)</label><input id="wallet-target" type="number" min="0.01" step="0.01" value={target} onChange={e => setTarget(e.target.value)} placeholder="e.g. 500000" /></div>
          <div><label htmlFor="wallet-description">Description (optional)</label><textarea id="wallet-description" maxLength={240} value={description} onChange={e => setDescription(e.target.value)} placeholder="What are you saving for?" rows={3} /></div>
          {formError && <p className="error" role="alert">{formError}</p>}
          <div className="actions"><button className="primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Create wallet"}</button>{editing && <button type="button" className="secondary" disabled={busy} onClick={resetForm}>Cancel</button>}</div>
        </form>
        <p className="helper-text">Targets are for progress tracking only. They do not lock funds or guarantee a withdrawal or transfer.</p>
      </section>
      <section className="card">
        {actionError && <p className="error" role="alert">{actionError}</p>}
        <div className="panel-heading"><b>Your savings wallets</b><span>{items.length} WALLETS</span></div>
        {loading ? <p className="muted">Loading wallets…</p> : items.length === 0 ? <div className="empty"><span>＋</span><div><b>No savings wallets yet</b><p>Create a wallet for an individual goal, then link it to an allocation rule.</p></div></div> : items.map(wallet => {
          const percent = wallet.targetMinor ? Math.min(100, wallet.balanceMinor / wallet.targetMinor * 100) : null;
          return <article className="card" key={wallet.id} style={{ marginTop: 12, padding: 16 }}>
            <div className="sectiontitle"><div><h3>{wallet.name}</h3><small className="hint">{wallet.category}</small></div><b>{money(wallet.balanceMinor)}</b></div>
            {wallet.description && <p className="hint">{wallet.description}</p>}
            {percent !== null && <><div className="sectiontitle"><small>Target progress</small><small>{percent.toFixed(1)}% · {money(wallet.targetMinor!)}</small></div><div style={{ height: 7, background: "var(--surface-muted, #e8edf2)", borderRadius: 99, overflow: "hidden" }}><div style={{ height: "100%", width: `${percent}%`, background: "var(--accent, #2764d8)", borderRadius: 99 }} /></div></>}
            <div className="actions" style={{ marginTop: 14 }}><Link className="secondary linkbutton" href={`/wallets/${wallet.id}`}>View wallet</Link><button className="secondary" disabled={busy} onClick={() => beginEdit(wallet)}>Edit</button><button className="secondary" disabled={busy} onClick={() => void archive(wallet)}>Archive</button></div>
          </article>;
        })}
      </section>
    </div>
    {successOpen && <div className="modalback"><section className="modal success-modal" role="dialog" aria-modal="true" aria-labelledby="wallet-created-title"><span className="success-modal-icon">✓</span><h2 id="wallet-created-title">Wallet created successfully</h2><p>Your savings wallet is ready. You can review its details or return to your dashboard.</p><div className="actions"><button className="secondary" onClick={() => setSuccessOpen(false)}>Close</button><Link className="primary linkbutton" href="/dashboard">Go home</Link></div></section></div>}
  </WorkspaceShell>;
}
