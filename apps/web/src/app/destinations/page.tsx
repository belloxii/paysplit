"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Landmark, Plus, Search, WalletCards } from "lucide-react";
import { ApiError, Beneficiary, SavingsWallet, getBeneficiaries, getSavingsWallets } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

type Tab = "wallets" | "beneficiaries";
const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);

export default function DestinationsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("wallets");
  const [wallets, setWallets] = useState<SavingsWallet[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    Promise.all([getSavingsWallets(), getBeneficiaries()])
      .then(([walletData, beneficiaryData]) => {
        if (active) { setWallets(walletData); setBeneficiaries(beneficiaryData); }
      })
      .catch(cause => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
        else setError(cause instanceof Error ? cause.message : "Unable to load destinations.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  const filteredWallets = useMemo(() => wallets.filter(item => `${item.name} ${item.category}`.toLowerCase().includes(query.toLowerCase())), [wallets, query]);
  const filteredBeneficiaries = useMemo(() => beneficiaries.filter(item => `${item.accountName} ${item.bankName} ${item.maskedAccountNumber}`.toLowerCase().includes(query.toLowerCase())), [beneficiaries, query]);

  return <WorkspaceShell>
    <PageHeading eyebrow="MONEY DESTINATIONS" title="Destinations" description="Organise money in your internal savings wallets and manage the verified bank accounts you send money to." action={<Link className="primary linkbutton" href={tab === "wallets" ? "/wallets" : "/recipients"}><Plus size={16}/>{tab === "wallets" ? "Create wallet" : "Add beneficiary"}</Link>}/>
    {error && <p className="error" role="alert">{error}</p>}
    <section className="card destinations-card">
      <div className="destination-tabs" role="tablist" aria-label="Destination type">
        <button type="button" role="tab" aria-selected={tab === "wallets"} className={tab === "wallets" ? "destination-tab active" : "destination-tab"} onClick={() => { setTab("wallets"); setQuery(""); }}><WalletCards size={17}/> Wallets <span>{wallets.length}</span></button>
        <button type="button" role="tab" aria-selected={tab === "beneficiaries"} className={tab === "beneficiaries" ? "destination-tab active" : "destination-tab"} onClick={() => { setTab("beneficiaries"); setQuery(""); }}><Landmark size={17}/> Beneficiaries <span>{beneficiaries.length}</span></button>
      </div>
      <div className="destination-toolbar"><div><h2>{tab === "wallets" ? "Your wallets" : "Saved beneficiaries"}</h2><p>{tab === "wallets" ? "Internal destinations for savings, bills and financial goals." : "External bank accounts resolved and saved to your account."}</p></div><label className="destination-search"><Search size={15}/><input aria-label={tab === "wallets" ? "Search wallets" : "Search beneficiaries"} placeholder={tab === "wallets" ? "Search wallets" : "Search beneficiaries"} value={query} onChange={event => setQuery(event.target.value)}/></label></div>
      {loading ? <div className="empty">Loading your destinations…</div> : tab === "wallets" ? filteredWallets.length ? <div className="destination-grid">{filteredWallets.map(wallet => {
        const progress = wallet.targetMinor && wallet.targetMinor > 0 ? Math.min(100, Math.round(wallet.balanceMinor / wallet.targetMinor * 100)) : null;
        return <article className="destination-item wallet-destination" key={wallet.id}><div className="destination-item-top"><span className="destination-icon"><WalletCards size={19}/></span><span className="destination-category">{wallet.category.replaceAll("_", " ")}</span></div><h3>{wallet.name}</h3><strong>{money(wallet.balanceMinor)}</strong><small>Current balance</small>{progress !== null && <><div className="destination-progress"><span style={{width: `${progress}%`}}/></div><div className="destination-progress-meta"><span>{progress}% of target</span><span>{money(wallet.targetMinor!)}</span></div></>}<Link href="/wallets" className="destination-manage">Manage wallet <ArrowUpRight size={14}/></Link></article>;
      })}</div> : <div className="destination-empty"><WalletCards size={27}/><b>{wallets.length ? "No matching wallets" : "No savings wallets yet"}</b><p>{wallets.length ? "Try another search." : "Create a wallet to organise savings for your goals."}</p><Link className="primary linkbutton" href="/wallets">Create your first wallet</Link></div> : filteredBeneficiaries.length ? <div className="destination-beneficiary-list">{filteredBeneficiaries.map(item => <article className="beneficiary-destination" key={item.id}><span className="destination-icon"><Landmark size={18}/></span><div><b>{item.accountName}</b><small>{item.bankName} · {item.maskedAccountNumber}</small></div><span className="badge success">VERIFIED</span><Link href="/recipients" className="destination-manage">Manage <ArrowUpRight size={14}/></Link></article>)}</div> : <div className="destination-empty"><Landmark size={27}/><b>{beneficiaries.length ? "No matching beneficiaries" : "No beneficiaries saved yet"}</b><p>{beneficiaries.length ? "Try another search." : "Add a verified bank account when your identity verification is approved."}</p><Link className="primary linkbutton" href="/recipients">Add beneficiary</Link></div>}
    </section>
    <p className="hint destination-note">Wallets are internal destinations. Beneficiaries are external bank accounts. Creating or viewing a destination does not move money; transfers remain subject to approved KYC, available funds and server-side payout controls.</p>
  </WorkspaceShell>;
}
