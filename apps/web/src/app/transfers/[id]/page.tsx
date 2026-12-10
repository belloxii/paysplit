"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock3 } from "lucide-react";
import { ApiError, Beneficiary, Transfer, WalletAccount, getBeneficiaries, getTransfers, getWallets } from "../../../lib/api";
import { clearAccessToken, getAccessToken } from "../../../lib/auth";
import { WorkspaceShell } from "../../../components/ui/workspace-shell";
import { PageHeading } from "../../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);
const dateLabel = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeStyle: "short" }).format(new Date(value));
const statusClass = (status: string) => status.toUpperCase().includes("SUCCESS") ? "badge success" : status.toUpperCase().includes("FAILED") ? "badge failed" : "badge pending";

export default function TransferDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [beneficiary, setBeneficiary] = useState<Beneficiary | null>(null);
  const [wallet, setWallet] = useState<WalletAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    Promise.all([getTransfers(), getBeneficiaries(), getWallets()])
      .then(([transfers, beneficiaries, wallets]) => {
        if (!active) return;
        const item = transfers.find(value => value.id === params.id) ?? null;
        setTransfer(item);
        setBeneficiary(item ? beneficiaries.find(value => value.id === item.beneficiaryId) ?? null : null);
        setWallet(item ? wallets.find(value => value.id === item.walletAccountId) ?? null : null);
      })
      .catch(cause => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
        else setError(cause instanceof Error ? cause.message : "Unable to load transfer details.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id, router]);

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="TRANSACTION DETAILS" title="Transfer details" description="Review the status and destination details returned by PaySplit and the payment provider." action={<Link className="secondary linkbutton" href="/transactions"><ArrowLeft size={15}/> Transactions</Link>}/>
      {error && <p className="error" role="alert">{error}</p>}
      {loading ? <div className="card empty">Loading transfer details…</div> : !transfer ? <section className="card empty">Transfer not found. <Link href="/transactions">Return to transactions</Link>.</section> : <>
        <section className="transfer-detail-hero card">
          <span className="transfer-detail-icon">{transfer.status === "SUCCESSFUL" ? <CheckCircle2 size={21}/> : <Clock3 size={21}/>}</span>
          <small>{transfer.status === "SUCCESSFUL" ? "TOTAL DISBURSED AMOUNT" : "TRANSFER AMOUNT"}</small>
          <strong>{money(transfer.amountMinor)}</strong>
          <span className={statusClass(transfer.status)}>{transfer.status.replaceAll("_", " ")}</span>
          <p>{transfer.status === "SUCCESSFUL" ? "The provider reported a successful payout." : transfer.status === "FAILED" ? "The provider reported that this payout failed. Check your wallet ledger for the corresponding release or refund." : "This payout is not yet confirmed as successful. Funds may remain reserved while PaySplit waits for provider confirmation or reconciliation."}</p>
        </section>
        <section className="card transfer-detail-list" style={{ marginTop: 16 }}>
          <div className="sectiontitle"><h3>Transfer information</h3></div>
          <div><span>Recipient / destination</span><b>{beneficiary?.accountName ?? "Saved beneficiary"}</b></div>
          <div><span>Bank</span><b>{beneficiary?.bankName ?? "Bank details unavailable"}</b></div>
          <div><span>Account number</span><b>{beneficiary?.maskedAccountNumber ?? "Protected"}</b></div>
          <div><span>Destination type</span><b>External bank beneficiary</b></div>
          <div><span>Source wallet</span><b>{wallet?.name ?? "Wallet"}</b></div>
          <div><span>Timestamp</span><b>{dateLabel(transfer.createdAt)}</b></div>
          <div><span>Settlement reference</span><b>{transfer.reference}</b></div>
          <div><span>Provider reference</span><b>{transfer.providerTransferId ?? "Awaiting provider reference"}</b></div>
          <div><span>Narration</span><b>{transfer.narration}</b></div>
        </section>
        <p className="hint" style={{ marginTop: 14 }}>Transfer status is sourced from the backend. Do not treat pending or review states as completed payouts. The backend controls retries, idempotency, reconciliation and any refund to the originating wallet.</p>
      </>}
    </WorkspaceShell>
  );
}
