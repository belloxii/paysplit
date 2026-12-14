"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, ShieldCheck } from "lucide-react";
import { ApiError, Bank, Beneficiary, ResolvedBeneficiary, createBeneficiary, getBanks, getBeneficiaries, getCurrentKycSession, resolveBeneficiary } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const categories = ["FAMILY", "PERSONAL", "RENT", "UTILITIES", "EDUCATION", "BILLS", "OTHER"];

export default function RecipientsPage() {
  const router = useRouter();
  const [banks, setBanks] = useState<Bank[]>([]);
  const [items, setItems] = useState<Beneficiary[]>([]);
  const [bankCode, setBankCode] = useState("");
  const [bankSearch, setBankSearch] = useState("");
  const [bankListOpen, setBankListOpen] = useState(false);
  const [accountNumber, setAccountNumber] = useState("");
  const [category, setCategory] = useState("FAMILY");
  const [narration, setNarration] = useState("");
  const [resolved, setResolved] = useState<ResolvedBeneficiary | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [resolveError, setResolveError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const [kycStatus, setKycStatus] = useState("UNKNOWN");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    Promise.all([getBanks(), getBeneficiaries()])
      .then(([bankData, beneficiaryData]) => {
        if (!active) return;
        const uniqueBanks = Array.from(new Map(bankData.map(bank => [bank.code, bank])).values());
        setBanks(uniqueBanks);
        setItems(beneficiaryData);
        if (uniqueBanks[0]) {
          setBankCode(uniqueBanks[0].code);
          setBankSearch(uniqueBanks[0].name);
        }
      })
      .catch(cause => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          clearAccessToken();
          router.replace("/login");
        } else setLoadError(cause instanceof Error ? cause.message : "Unable to load beneficiary data.");
      })
      .finally(() => { if (active) setLoading(false); });
    getCurrentKycSession().then(session => {
      if (active) setKycStatus(session.status);
    }).catch(() => {
      if (active) setKycStatus("NOT_STARTED");
    });
    return () => { active = false; };
  }, [router]);

  const filteredBanks = useMemo(() => {
    const normalized = bankSearch.trim().toLowerCase();
    return banks.filter(bank => !normalized || bank.name.toLowerCase().includes(normalized) || bank.code.toLowerCase().includes(normalized));
  }, [banks, bankSearch]);

  const selectedBank = banks.find(bank => bank.code === bankCode);

  const filtered = useMemo(() => items.filter(item =>
    `${item.accountName} ${item.bankName} ${item.maskedAccountNumber} ${item.category}`
      .toLowerCase().includes(query.toLowerCase())), [items, query]);

  async function resolve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResolveError("");
    setSaveError("");
    setNotice("");
    setResolved(null);
    if (!/^\d{10}$/.test(accountNumber)) {
      setResolveError("Enter a valid 10-digit Nigerian account number.");
      return;
    }
    setBusy(true);
    try {
      setResolved(await resolveBeneficiary(bankCode, accountNumber));
    } catch (cause) {
      setResolveError(cause instanceof Error ? cause.message : "Unable to verify this bank account.");
    } finally { setBusy(false); }
  }

  async function save(createRule = false) {
    if (!resolved) return;
    setSaveError("");
    setNotice("");
    setBusy(true);
    try {
      const beneficiary = await createBeneficiary(resolved.bankCode, resolved.accountNumber, category, narration);
      setItems(current => [beneficiary, ...current.filter(item => item.id !== beneficiary.id)]);
      setResolved(null);
      setAccountNumber("");
      setNarration("");
      if (createRule) {
        router.push(`/allocations?beneficiaryId=${encodeURIComponent(beneficiary.id)}`);
      } else {
        setNotice("Beneficiary saved. You can now view its details or create a split rule.");
      }
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Unable to save beneficiary.");
    } finally { setBusy(false); }
  }

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="PAYEES & BENEFICIARIES" title="Recipients"
        description="Save verified bank destinations and manage the rules that use them." />
      {loadError && <p className="error" role="alert">{loadError}</p>}
      {notice && <p className="feedback success-feedback" role="status">{notice}</p>}
      <div className="twocol" style={{ marginTop: 20 }} onClick={event => { if (!(event.target as HTMLElement).closest(".bank-combobox")) setBankListOpen(false); }}>
        <section className="card">
          <div className="sectiontitle"><h3>Add a bank beneficiary</h3><span className="badge pending">FLUTTERWAVE</span></div>
          <form onSubmit={resolve}>
            <label htmlFor="beneficiary-bank-search">Bank</label>
            <div className="bank-combobox">
              <input
                id="beneficiary-bank-search"
                type="search"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={bankListOpen}
                aria-controls="beneficiary-bank-options"
                aria-label="Search banks by name"
                placeholder="Search bank name or code"
                value={bankSearch}
                disabled={loading || busy}
                autoComplete="off"
                onFocus={() => setBankListOpen(true)}
                onChange={event => {
                  setBankSearch(event.target.value);
                  setBankCode("");
                  setResolved(null);
                  setBankListOpen(true);
                }}
                onKeyDown={event => {
                  if (event.key === "Escape") setBankListOpen(false);
                  const onlyMatch = filteredBanks.length === 1 ? filteredBanks[0] : undefined;
                  if (event.key === "Enter" && onlyMatch) {
                    event.preventDefault();
                    setBankCode(onlyMatch.code);
                    setBankSearch(onlyMatch.name);
                    setBankListOpen(false);
                  }
                }}
              />
              {bankListOpen && !loading && (
                <div id="beneficiary-bank-options" className="bank-combobox-options" role="listbox" aria-label="Available banks">
                  {filteredBanks.length ? filteredBanks.map(bank => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={bank.code === bankCode}
                      className={bank.code === bankCode ? "bank-combobox-option selected" : "bank-combobox-option"}
                      key={bank.code}
                      onClick={() => {
                        setBankCode(bank.code);
                        setBankSearch(bank.name);
                        setResolved(null);
                        setBankListOpen(false);
                      }}
                    >
                      <span>{bank.name}</span><small>{bank.code}</small>
                    </button>
                  )) : <p className="bank-combobox-empty">No banks match “{bankSearch}”.</p>}
                </div>
              )}
            </div>
            {selectedBank && <small className="hint">Selected bank: {selectedBank.name}</small>}
            <label htmlFor="beneficiary-account">Account number</label>
            <input id="beneficiary-account" inputMode="numeric" maxLength={10} value={accountNumber}
              onChange={event => { setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10)); setResolved(null); }}
              placeholder="10-digit account number" />
            <label htmlFor="beneficiary-category">Category</label>
            <select id="beneficiary-category" value={category} onChange={event => setCategory(event.target.value)}>
              {categories.map(item => <option key={item} value={item}>{item.charAt(0) + item.slice(1).toLowerCase()}</option>)}
            </select>
            <label htmlFor="beneficiary-narration">Payment narration / reference (optional)</label>
            <input id="beneficiary-narration" maxLength={180} value={narration}
              onChange={event => setNarration(event.target.value)} placeholder="e.g. Monthly rent" />
            <button className="primary full" disabled={busy || loading || !bankCode || accountNumber.length !== 10}>
              {busy ? "Checking…" : "Resolve account name"}
            </button>
          {resolveError && <p className="error" role="alert">{resolveError}</p>}
          </form>
          {resolved && <div className="infocard card" style={{ marginTop: 16 }}>
            <small>ACCOUNT NAME CONFIRMED</small>
            <h3>{resolved.accountName}</h3>
            <p>{resolved.bankName} · {resolved.accountNumber}</p>
            {saveError && <p className="error" role="alert">{saveError}</p>}
            <div className="actions">
              <button className="secondary" disabled={busy} onClick={() => void save(false)}>Save beneficiary</button>
              <button className="primary" disabled={busy} onClick={() => void save(true)}>Save & create split rule <ArrowRight size={15}/></button>
            </div>
          </div>}
          <div className="kyc-gate-note" style={{ marginTop: 16 }}>
            <ShieldCheck size={17}/>
            <p><b>KYC controls payouts, not setup.</b> You can save and configure beneficiaries before approval. PaySplit will block actual transfers until your identity verification is approved. Current status: <strong>{kycStatus.replaceAll("_", " ")}</strong>.</p>
          </div>
          <p className="hint">Account numbers are encrypted at rest. Saved beneficiary lists and detail pages return masked account numbers only.</p>
        </section>
        <section className="card">
          <div className="sectiontitle"><h3>Saved beneficiaries</h3><span>{items.length} RECIPIENTS</span></div>
          <label className="searchbox" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Search size={16}/>
            <input aria-label="Search beneficiaries" placeholder="Search name, bank or category" value={query} onChange={event => setQuery(event.target.value)}/>
          </label>
          {loading ? <p className="hint">Loading beneficiaries…</p> : filtered.length ? filtered.map(item =>
            <Link className="allocation" key={item.id} href={`/recipients/${item.id}`}>
              <i/>
              <div className="allocationbody"><b>{item.accountName}</b><small>{item.bankName} · {item.maskedAccountNumber} · {item.category}</small></div>
              <span className="badge success">DETAILS</span>
            </Link>
          ) : <div className="empty">{items.length ? "No matching beneficiaries." : "No beneficiaries saved yet."}</div>}
        </section>
      </div>
      <p className="hint" style={{ marginTop: 18 }}>Saving a beneficiary does not send money. External payouts are authorized and reconciled separately through the backend transfer workflow.</p>
    </WorkspaceShell>
  );
}
