"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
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
  const [identityType, setIdentityType] = useState<"BVN" | "NIN">("NIN");
  const [identityNumber, setIdentityNumber] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
        setError(cause instanceof Error ? cause.message : "Unable to load your collection account.");
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function provision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice("");
    if (!verified) { setError("Complete identity verification before creating a permanent collection account."); return; }
    if (!/^[0-9]{11}$/.test(identityNumber)) { setError("Enter a valid 11-digit BVN or NIN."); return; }
    if (!consent) { setError("Please confirm consent before continuing."); return; }
    setBusy(true);
    try {
      const account = await createPermanentVirtualAccount(identityType, identityNumber, crypto.randomUUID());
      setAccounts(current => [account, ...current.filter(item => item.accountType !== "STATIC")]);
      setIdentityNumber("");
      setConsent(false);
      setNotice("Your permanent collection account has been created. Use these details for incoming salary and bank transfers.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create your permanent collection account.");
    } finally { setBusy(false); }
  }

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="SALARY FUNDING" title="Your collection account" description="Use one reusable Nigerian bank account for incoming salary and other PaySplit funding."/>
      {(error || notice) && <p className={error ? "error" : "feedback success-feedback"} role="status">{error || notice}</p>}
      {loading ? <section className="card" style={{ marginTop: 20 }}><p className="hint">Loading your collection account…</p></section> : permanentAccount ? (
        <section className="card" style={{ marginTop: 20 }}>
          <div className="sectiontitle"><div><h3>Permanent salary collection account</h3><p className="hint">This account is reusable and assigned to your PaySplit profile.</p></div><span className="badge success">ACTIVE</span></div>
          <div className="accountgrid">
            <article className="accountcard">
              <div className="sectiontitle"><b>{permanentAccount.bankName}</b><Landmark size={18}/></div>
              <small>Account number</small>
              <strong className="accountnumber">{permanentAccount.accountNumber}</strong>
              <button className="text-action" type="button" onClick={() => void navigator.clipboard.writeText(permanentAccount.accountNumber)}><Copy size={14}/> Copy account number</button>
              <div className="allocation"><span>Account name</span><b>PaySplit collection</b></div>
              <small>Reference: {permanentAccount.txRef}</small>
              <p className="hint">Account details are provided by Flutterwave. Incoming transfers are credited only after provider verification and webhook processing.</p>
            </article>
          </div>
        </section>
      ) : (
        <section className="card" style={{ marginTop: 20 }}>
          <div className="sectiontitle"><div><h3>Create your permanent collection account</h3><p className="hint">Flutterwave requires a BVN or NIN to provision a static NGN account.</p></div><ShieldCheck size={20}/></div>
          {!verified ? (
            <div className="empty"><ShieldCheck size={24}/><div><b>Identity verification required</b><p>Complete the secure Dojah identity and liveness flow first. You can return here after approval.</p><Link className="secondary linkbutton" href="/kyc">Continue to identity verification <ArrowRight size={15}/></Link></div></div>
          ) : (
            <form className="rule-form" style={{ gridTemplateColumns: "1fr" }} onSubmit={provision}>
              <div><label htmlFor="collection-identity-type">Identity type</label><select id="collection-identity-type" value={identityType} onChange={event => setIdentityType(event.target.value as "BVN" | "NIN")}><option value="NIN">National Identification Number (NIN)</option><option value="BVN">Bank Verification Number (BVN)</option></select></div>
              <div><label htmlFor="collection-identity-number">{identityType}</label><input id="collection-identity-number" type="password" inputMode="numeric" autoComplete="off" maxLength={11} minLength={11} pattern="[0-9]{11}" required value={identityNumber} onChange={event => setIdentityNumber(event.target.value.replace(/[^0-9]/g, "").slice(0, 11))} placeholder="Enter 11 digits" /></div>
              <label className="checkbox-row"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/> I consent to PaySplit sending this {identityType} to Flutterwave solely to create my permanent collection account.</label>
              <p className="hint">Your identifier is sent to Flutterwave over the secured server connection and is not saved in PaySplit's application database. It is not displayed again after submission. Do not enter another person's identity number.</p>
              <button className="primary" disabled={busy || !consent || identityNumber.length !== 11}>{busy ? "Creating account…" : "Create permanent collection account"} <ArrowRight size={16}/></button>
            </form>
          )}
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
