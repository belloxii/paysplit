"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Copy, Landmark, ShieldCheck } from "lucide-react";
import { ApiError, createPermanentVirtualAccount, getCurrentKycSession, getVirtualAccounts, KycSession, VirtualAccount } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

export default function CollectionAccountPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<VirtualAccount[]>([]);
  const [kyc, setKyc] = useState<KycSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [provisionError, setProvisionError] = useState("");
  const [notice, setNotice] = useState("");

  const permanentAccount = useMemo(
    () => accounts.find(account => account.accountType === "STATIC") ?? null,
    [accounts],
  );
  const verified = kyc?.status === "APPROVED";

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    Promise.all([
      getVirtualAccounts(),
      getCurrentKycSession().catch(cause => {
        if (cause instanceof ApiError && cause.status === 404) return null;
        throw cause;
      }),
    ]).then(([accountData, kycData]) => {
      if (!active) return;
      setAccounts(accountData);
      setKyc(kycData);
    }).catch(cause => {
      if (!active) return;
      if (cause instanceof ApiError && cause.status === 401) {
        clearAccessToken(); router.replace("/login");
      } else {
        setLoadError(cause instanceof Error ? cause.message : "Unable to load your collection account.");
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function provision() {
    setProvisionError(""); setNotice("");
    if (!verified) { setProvisionError("Complete identity verification before creating a permanent collection account."); return; }
    setBusy(true);
    try {
      const account = await createPermanentVirtualAccount(crypto.randomUUID());
      setAccounts(current => [account, ...current.filter(item => item.accountType !== "STATIC")]);
      setNotice("Your permanent collection account has been created. Use these details for incoming salary and bank transfers.");
    } catch (cause) {
      setProvisionError(cause instanceof Error ? cause.message : "Unable to create your permanent collection account.");
    } finally { setBusy(false); }
  }

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="SALARY FUNDING" title="Your collection account" description="Use one reusable Nigerian bank account for incoming salary and other PaySplit funding."/>
      {loadError && <p className="error" role="alert">{loadError}</p>}
      {notice && <p className="feedback success-feedback" role="status">{notice}</p>}
      {loading ? <section className="card" style={{ marginTop: 20 }}><p className="hint">Loading your collection account…</p></section> : permanentAccount ? (
        <section className="card" style={{ marginTop: 20 }}>
          <div className="sectiontitle"><div><h3>Permanent salary collection account</h3><p className="hint">This account is reusable and assigned to your PaySplit profile.</p></div><span className="badge success">ACTIVE</span></div>
          <div className="accountgrid">
            <article className="accountcard">
              <div className="sectiontitle"><b>{permanentAccount.bankName}</b><Landmark size={18}/></div>
              <small>Account number</small>
              <strong className="accountnumber">{permanentAccount.accountNumber}</strong>
              <button className="text-action" type="button" onClick={() => void navigator.clipboard.writeText(permanentAccount.accountNumber)}><Copy size={14}/> Copy account number</button>
              
              <small>Reference: {permanentAccount.txRef}</small>
              <p className="hint">Account details are provided by Flutterwave. Incoming transfers are credited only after provider verification and webhook processing.</p>
            </article>
          </div>
        </section>
      ) : (
        <section className="card" style={{ marginTop: 20 }}>
          <div className="sectiontitle"><div><h3>Create your permanent collection account</h3><p className="hint">Your securely captured {kyc?.identityType ?? "NIN/BVN"} is used to provision a static NGN account.</p></div><ShieldCheck size={20}/></div>
          {!verified ? (
            <div className="empty"><ShieldCheck size={24}/><div><b>Identity verification required</b><p>Complete the secure Dojah identity and liveness flow first. You can return here after approval.</p><Link className="secondary linkbutton" href="/kyc">Continue to identity verification <ArrowRight size={15}/></Link></div></div>
          ) : (
            <div className="rule-form" style={{ gridTemplateColumns: "1fr" }}>
              <p className="hint">Your {kyc?.identityType ?? "NIN/BVN"} was captured securely during identity verification. You do not need to enter it again.</p>
              {provisionError && <p className="error" role="alert">{provisionError}</p>}
              <button className="primary" type="button" disabled={busy} onClick={() => void provision()}>{busy ? "Creating account…" : "Generate Account"} <ArrowRight size={16}/></button>
            </div>         )}
        </section>
      )}
      <section className="card" style={{ marginTop: 16 }}>
        <div className="sectiontitle"><h3>How incoming salary is handled</h3><ShieldCheck size={18}/></div>
        <ul>
          <li>Share this dedicated account number with your employer or payroll team.</li>
          <li>Incoming payments are verified with Flutterwave before any wallet balance is credited.</li>
          <li>Your saved split rules are applied through the ledger-backed allocation process.</li>
          <li>This is a sandbox integration; do not send real money while using test credentials.</li>
        </ul>
      </section>
    </WorkspaceShell>
  );
}
