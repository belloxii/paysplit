"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError, AllocationPreview, AllocationRule, AllocationRuleType, Beneficiary, ManualAllocation, SalarySchedule, SavingsWallet, WalletAccount, createRule, deleteRule, executeManualAllocation, getBeneficiaries, getCurrentKycSession, getRules, getSalarySchedule, getSavingsWallets, getWallets, previewAllocation, updateRule } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);
const valueLabel = (rule: AllocationRule) => rule.type === "FIXED" ? money(rule.value) : `${(rule.value / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 })}%`;

export default function AllocationsPage() {
  const router = useRouter();
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [wallets, setWallets] = useState<WalletAccount[]>([]);
  const [savingsWallets, setSavingsWallets] = useState<SavingsWallet[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [salarySchedule, setSalarySchedule] = useState<SalarySchedule | null>(null);
  const [kycApproved, setKycApproved] = useState(false);
  const [salaryPreview, setSalaryPreview] = useState<AllocationPreview | null>(null);
  const [manualAmount, setManualAmount] = useState("");
  const [manualBusy, setManualBusy] = useState(false);
  const [manualResult, setManualResult] = useState<ManualAllocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<AllocationRuleType>("FIXED");
  const [value, setValue] = useState("");
  const [priority, setPriority] = useState("10");
  const [ruleFilter, setRuleFilter] = useState<"ALL" | "ACTIVE" | "PAUSED">("ALL");
  const [ruleSearch, setRuleSearch] = useState("");
  const [destinationType, setDestinationType] = useState<"WALLET" | "BENEFICIARY">("WALLET");
  const [beneficiaryId, setBeneficiaryId] = useState("");
  const [walletId, setWalletId] = useState("");
  const [loadError, setLoadError] = useState("");
  const [ruleError, setRuleError] = useState("");
  const [manualError, setManualError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [successOpen, setSuccessOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function refresh() {
    const [ruleData, walletData, beneficiaryData, savingsData, scheduleData] = await Promise.all([
      getRules(), getWallets(), getBeneficiaries(), getSavingsWallets(), getSalarySchedule(),
    ]);
    setRules(ruleData); setWallets(walletData); setBeneficiaries(beneficiaryData); setSavingsWallets(savingsData);
    setSalarySchedule(scheduleData);
    if (scheduleData?.expectedAmountMinor && scheduleData.expectedAmountMinor > 0) {
      try { setSalaryPreview(await previewAllocation(scheduleData.expectedAmountMinor)); }
      catch { setSalaryPreview(null); }
    } else setSalaryPreview(null);
  }

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getCurrentKycSession().then(session => {
      if (active) setKycApproved(session.status === "APPROVED");
    }).catch(() => { if (active) setKycApproved(false); });
    Promise.all([getRules(), getWallets(), getBeneficiaries(), getSavingsWallets(), getSalarySchedule()]).then(async ([ruleData, walletData, beneficiaryData, savingsData, scheduleData]) => {
      if (!active) return;
      setRules(ruleData); setWallets(walletData); setBeneficiaries(beneficiaryData); setSavingsWallets(savingsData);
      setSalarySchedule(scheduleData);
      const requestedBeneficiaryId = new URLSearchParams(window.location.search).get("beneficiaryId");
      if (requestedBeneficiaryId && beneficiaryData.some(item => item.id === requestedBeneficiaryId)) {
        setDestinationType("BENEFICIARY");
        setBeneficiaryId(requestedBeneficiaryId);
        setWalletId("");
        const existingRule = ruleData.find(rule => rule.destinationType === "BENEFICIARY"
          && rule.destinationReference === requestedBeneficiaryId);
        if (existingRule) {
          setEditingId(existingRule.id);
          setName(existingRule.name);
          setType(existingRule.type);
          setValue(String(existingRule.value / 100));
          setPriority(String(existingRule.priority));
          setNotice("This beneficiary already has a split rule. Review and update it below.");
        } else {
          const selected = beneficiaryData.find(item => item.id === requestedBeneficiaryId);
          setName(selected?.accountName ?? "");
          setNotice("Beneficiary selected. Configure its split rule below.");
        }
      }
      if (scheduleData?.expectedAmountMinor && scheduleData.expectedAmountMinor > 0) {
        try {
          const preview = await previewAllocation(scheduleData.expectedAmountMinor);
          if (active) setSalaryPreview(preview);
        } catch { if (active) setSalaryPreview(null); }
      }
    })
      .catch(cause => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
        else setLoadError(cause instanceof Error ? cause.message : "Unable to load allocation rules.");
      }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setRuleError(""); setNotice("");
    const amount = Number(value);
    const priorityValue = Number(priority);
    if (!name.trim() || !Number.isFinite(amount) || amount <= 0 || (type === "PERCENTAGE" && amount > 100) || !Number.isSafeInteger(priorityValue) || priorityValue < 1 || priorityValue > 10) {
      setRuleError(type === "PERCENTAGE" ? "Enter a percentage greater than zero and no more than 100, and a priority from 1 to 10." : "Enter a name, valid amount and a priority from 1 to 10.");
      return;
    }
    if (destinationType === "BENEFICIARY" && !beneficiaryId) {
      setRuleError("Choose a saved bank beneficiary for this payout rule.");
      return;
    }
    if (destinationType === "WALLET" && !walletId) {
      setRuleError("Create or select a savings wallet for this allocation rule.");
      return;
    }
    const selectedBeneficiary = beneficiaries.find(item => item.id === beneficiaryId);
    setBusy(true);
    try {
      const payload = {
        name: name.trim() || (selectedBeneficiary ? selectedBeneficiary.accountName : ""),
        type,
        value: Math.round(amount * 100),
        priority: priorityValue,
        enabled: kycApproved,
        destinationType,
        destinationReference: destinationType === "BENEFICIARY" ? beneficiaryId : walletId,
      };
      if (editingId) await updateRule(editingId, payload); else await createRule(payload);
      await refresh(); setName(""); setValue(""); setBeneficiaryId(""); setWalletId(""); setPriority("10"); setEditingId(null);
      setNotice(!kycApproved
        ? "Rule saved as a draft. Complete identity verification before activating it or executing a split."
        : editingId ? "Allocation rule updated." : "Rule saved. It will be evaluated against eligible verified funds.");
      setSuccessOpen(!editingId && kycApproved);
    } catch (cause) { setRuleError(cause instanceof Error ? cause.message : "Unable to save this rule."); }
    finally { setBusy(false); }
  }


  async function runManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setManualError(""); setNotice(""); setManualResult(null);
    if (!kycApproved) {
      setManualError("Complete identity verification before executing a manual split.");
      return;
    }
    const amountMinor = Math.round(Number(manualAmount) * 100);
    const available = wallets.find(wallet => wallet.type === "AVAILABLE")?.balanceMinor ?? 0;
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > available) {
      setManualError("Enter an amount greater than zero and no more than your available wallet balance.");
      return;
    }
    setManualBusy(true);
    try {
      const result = await executeManualAllocation(amountMinor, crypto.randomUUID());
      setManualResult(result);
      setManualAmount("");
      await refresh();
      setNotice("Manual allocation completed; beneficiary payouts are queued for processing.");
    } catch (cause) { setManualError(cause instanceof Error ? cause.message : "Unable to run manual allocation."); }
    finally { setManualBusy(false); }
  }

  const visibleRules = rules.filter(rule => {
    const matchesStatus = ruleFilter === "ALL" || rule.enabled === (ruleFilter === "ACTIVE");
    const destinationName = rule.destinationType === "BENEFICIARY"
      ? beneficiaries.find(item => item.id === rule.destinationReference)?.accountName ?? "Beneficiary"
      : savingsWallets.find(item => item.id === rule.destinationReference)?.name ?? "Savings wallet";
    const haystack = [rule.name, destinationName, rule.type, rule.destinationType].join(" ").toLowerCase();
    return matchesStatus && haystack.includes(ruleSearch.trim().toLowerCase());
  });
  function edit(rule: AllocationRule) {
    setEditingId(rule.id); setName(rule.name); setType(rule.type);
    setValue(String(rule.value / 100)); setPriority(String(rule.priority));
    setDestinationType(rule.destinationType as "WALLET" | "BENEFICIARY");
    setWalletId(rule.destinationType === "WALLET" ? rule.destinationReference ?? "" : "");
    setBeneficiaryId(rule.destinationType === "BENEFICIARY" ? rule.destinationReference ?? "" : "");
    setRuleError(""); setNotice("");
  }

  async function toggleRule(rule: AllocationRule) {
    if (!rule.enabled && !kycApproved) {
      setActionError("Complete identity verification before activating split rules.");
      return;
    }
    setBusy(true); setActionError(""); setNotice("");
    try {
      await updateRule(rule.id, { name: rule.name, type: rule.type, value: rule.value,
        priority: rule.priority, enabled: !rule.enabled, destinationType: rule.destinationType,
        destinationReference: rule.destinationReference });
      await refresh(); setNotice(`${rule.name} ${rule.enabled ? "paused" : "activated"}.`);
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : "Unable to update this rule."); }
    finally { setBusy(false); }
  }

  async function remove(rule: AllocationRule) {
    setBusy(true); setActionError(""); setNotice("");
    try { await deleteRule(rule.id); await refresh(); setNotice(`${rule.name} removed.`); }
    catch (cause) { setActionError(cause instanceof Error ? cause.message : "Unable to remove this rule."); }
    finally { setBusy(false); }
  }

  return <WorkspaceShell>
    <PageHeading eyebrow="SALARY MANAGEMENT" title="Allocations" description="Choose how an income amount is divided between your savings goals and planned destinations."/>
    {loadError && <p className="error" role="alert">{loadError}</p>}{notice && <p className="feedback success-feedback" role="status">{notice}</p>}
    {!kycApproved && <div className="kyc-gate-note" style={{ marginTop: 16 }}><p><b>Draft configuration only.</b> You can create and edit split rules before KYC approval. Activating rules, automatic splitting and manual execution remain blocked until verification is approved. <Link href="/kyc">Complete verification</Link>.</p></div>}
    <div className="rule-overview-grid">
      <section className="card rule-overview"><small>SALARY BASELINE</small><b>{salarySchedule?.expectedAmountMinor ? money(salarySchedule.expectedAmountMinor) : "Not configured"}</b><span>{salarySchedule?.expectedAmountMinor ? `${salarySchedule.frequency.toLowerCase()} expected income · next payday ${salarySchedule.nextPayDate}` : <><Link href="/salary">Set an expected salary</Link> to preview your allocation.</>}</span></section>
      <section className="card rule-overview"><small>ESTIMATED ALLOCATION</small><b>{salaryPreview ? money(salaryPreview.totalAllocatedMinor) : "—"}</b><span>{salaryPreview ? `${money(salaryPreview.remainingMinor)} remains unallocated from the expected income.` : "Add an expected salary and enabled rules to preview the split."}</span></section>
      <section className="card rule-overview"><small>ACTIVE RULES</small><b>{rules.filter(rule => rule.enabled).length}</b><span>Rules applied to eligible incoming funds.</span></section>
      <section className="card rule-overview"><small>DESTINATION MIX</small><b>{rules.filter(rule => rule.destinationType === "WALLET").length} wallets · {rules.filter(rule => rule.destinationType === "BENEFICIARY").length} beneficiaries</b><span>Internal savings and external bank destinations.</span></section>
    </div>
    <div className="twocol" style={{ marginTop: 16 }}>
      <section className="card"><div className="sectiontitle"><div><h3>Salary rules</h3><p className="hint">Rules are evaluated by priority when an eligible deposit is received.</p></div><span>{rules.length} TOTAL</span></div>
        {actionError && <p className="error" role="alert">{actionError}</p>}
        <div className="rule-filters">{(["ALL", "ACTIVE", "PAUSED"] as const).map(item => <button type="button" key={item} className={ruleFilter === item ? "rule-filter active" : "rule-filter"} onClick={() => setRuleFilter(item)}>{item === "ALL" ? "All" : item === "ACTIVE" ? "Active" : "Paused"} <span>{item === "ALL" ? rules.length : rules.filter(rule => rule.enabled === (item === "ACTIVE")).length}</span></button>)}</div>
        <label className="searchbox" style={{display:"flex",alignItems:"center",gap:8,margin:"12px 0"}}><span className="hint">Search rules</span><input aria-label="Search split rules" placeholder="Search rule or destination" value={ruleSearch} onChange={event => setRuleSearch(event.target.value)}/></label>
        {loading ? <p className="muted">Loading rules…</p> : visibleRules.length === 0 ? <div className="empty"><span>＋</span><div><b>No rules in this view</b><p>Create a rule or change the filter.</p></div></div> : visibleRules.map(rule => <article className="rule rule-figma" key={rule.id}><span className="rule-icon">{rule.type === "FIXED" ? "₦" : "%"}</span><span className="rule-name"><b>{rule.name}</b><small>{rule.type === "FIXED" ? "Fixed amount" : "Percentage of income"} · {rule.destinationType === "BENEFICIARY" ? "Beneficiary account" : (savingsWallets.find(wallet => wallet.id === rule.destinationReference)?.name ?? "Savings wallet")}</small><small>Priority {rule.priority} · {rule.enabled ? (kycApproved ? "Active" : "Execution paused pending KYC") : "Paused"}</small><small>Created {new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" }).format(new Date(rule.createdAt))}</small><small>Allocated this month {money(rule.allocatedThisMonthMinor ?? 0)}</small></span><span className="rule-value"><b>{valueLabel(rule)}</b><small>{rule.destinationType === "BENEFICIARY" ? "External payout" : "Internal wallet"}</small></span><div className="rule-actions"><button type="button" className="secondary small" disabled={busy} onClick={() => edit(rule)}>Edit</button><button type="button" className="secondary small" disabled={busy || (!rule.enabled && !kycApproved)} onClick={() => void toggleRule(rule)}>{rule.enabled ? "Pause" : !kycApproved ? "KYC required" : "Activate"}</button><button className="remove-rule" disabled={busy} onClick={() => void remove(rule)} aria-label={`Delete ${rule.name}`}>×</button></div></article>)}
      </section>
      <section className="card"><div className="panel-heading"><b>{editingId ? "Edit allocation rule" : "Add a rule"}</b><span>CONFIGURATION</span></div>
        <form className="rule-form" style={{ gridTemplateColumns: "1fr" }} onSubmit={submit}>
          <div><label htmlFor="rule-name">Rule name</label><input id="rule-name" required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="Emergency savings or family support" /></div>
          <div><label htmlFor="rule-priority">Priority</label><input id="rule-priority" type="number" min="1" max="10" step="1" required value={priority} onChange={e => setPriority(e.target.value)} /></div>
          <div><label htmlFor="rule-destination">Destination</label><select id="rule-destination" value={destinationType} onChange={e => { setDestinationType(e.target.value as "WALLET" | "BENEFICIARY"); setBeneficiaryId(""); setWalletId(""); }}><option value="WALLET">Savings wallet</option><option value="BENEFICIARY">Bank beneficiary payout</option></select></div>
          {destinationType === "WALLET" && <div><label htmlFor="rule-wallet">Savings wallet</label><select id="rule-wallet" required value={walletId} onChange={e => { setWalletId(e.target.value); const selected = savingsWallets.find(item => item.id === e.target.value); if (selected && !name.trim()) setName(selected.name); }}><option value="">Choose a savings wallet</option>{savingsWallets.map(item => <option key={item.id} value={item.id}>{item.name} · {item.category}</option>)}</select>{savingsWallets.length === 0 && <small className="helper-text">Create a savings wallet before adding a savings allocation rule. <Link href="/wallets">Manage wallets</Link>.</small>}</div>}
          {destinationType === "BENEFICIARY" && <div><label htmlFor="rule-beneficiary">Saved beneficiary</label><select id="rule-beneficiary" required value={beneficiaryId} onChange={e => { setBeneficiaryId(e.target.value); const selected = beneficiaries.find(item => item.id === e.target.value); if (selected && !name.trim()) setName(selected.accountName); }}><option value="">Choose a beneficiary</option>{beneficiaries.map(item => <option key={item.id} value={item.id}>{item.accountName} · {item.bankName} · {item.maskedAccountNumber}</option>)}</select>{beneficiaries.length === 0 && <small className="helper-text">Add a bank beneficiary before creating a payout rule.</small>}</div>}
          <div><label htmlFor="rule-type">Rule type</label><select id="rule-type" value={type} onChange={e => setType(e.target.value as AllocationRuleType)}><option value="FIXED">Fixed amount (NGN)</option><option value="PERCENTAGE">Percentage of income</option></select></div>
          <div><label htmlFor="rule-value">{type === "FIXED" ? "Amount in naira" : "Percentage"}</label><input id="rule-value" type="number" min={destinationType === "BENEFICIARY" && type === "FIXED" ? "1" : "0.01"} step={destinationType === "BENEFICIARY" && type === "FIXED" ? "1" : "0.01"} required value={value} onChange={e => setValue(e.target.value)} /></div>
          {ruleError && <p className="error" role="alert">{ruleError}</p>}
          <div className="actions"><button className="primary" disabled={busy}>{busy ? "Saving…" : editingId ? "Update rule" : "Save rule"}</button>{editingId && <button type="button" className="secondary" disabled={busy} onClick={() => { setEditingId(null); setName(""); setValue(""); setPriority("10"); setBeneficiaryId(""); setWalletId(""); }}>Cancel edit</button>}</div>
        </form>
        <p className="helper-text">Savings rules move funds into internal wallets. Beneficiary rules queue a bank payout through the KYC-gated payout dispatcher. Fixed bank payouts must be whole naira; percentage payouts round down to whole naira. Manual splits post savings allocations and queue beneficiary payouts for the backend dispatcher.</p>
      </section>
    </div>
    <section className="card" style={{ marginTop: 16 }}>
      <div className="sectiontitle"><h3>Run a manual split</h3><span className="badge pending">AVAILABLE WALLET</span></div>
      <p className="hint">Choose an amount from your verified Available wallet. Enabled allocation rules move savings amounts into savings buckets and queue beneficiary payouts from the Pending payouts wallet; any remainder stays available.</p>
      <div className="amountpreview">Available balance<strong>{money(wallets.find(wallet => wallet.type === "AVAILABLE")?.balanceMinor ?? 0)}</strong></div>
      <form onSubmit={runManual} className="actions">
        <input aria-label="Manual allocation amount in naira" type="number" min="0.01" step="0.01" value={manualAmount} onChange={e => setManualAmount(e.target.value)} placeholder="Amount to split (NGN)" />
        {manualError && <p className="error" role="alert">{manualError}</p>}
        <button className="primary" disabled={!kycApproved || manualBusy || !rules.some(rule => rule.enabled) || (wallets.find(wallet => wallet.type === "AVAILABLE")?.balanceMinor ?? 0) <= 0}>{manualBusy ? "Allocating…" : "Run manual allocation"}</button>
      </form>
      {manualResult && <p className="feedback success-feedback">Allocated {money(manualResult.totalAllocatedMinor)}. Remaining in Available: {money(manualResult.remainingMinor)}.</p>}
      <p className="helper-text">Savings allocations are posted immediately. Beneficiary allocations are ring-fenced in Pending payouts and dispatched by the backend; approved KYC is required before the bank transfer can proceed.</p>
    </section>
    {successOpen && <div className="modalback"><section className="modal success-modal" role="dialog" aria-modal="true" aria-labelledby="rule-created-title"><span className="success-modal-icon">✓</span><h2 id="rule-created-title">Split rule created</h2><p>Your allocation rule has been saved. It will be evaluated by the backend when an eligible deposit is received.</p><div className="actions"><button className="secondary" onClick={() => setSuccessOpen(false)}>Close</button><Link className="primary linkbutton" href="/dashboard">Go home</Link></div></section></div>}
  </WorkspaceShell>;
}
