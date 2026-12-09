"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, AllocationRule, AllocationRuleType, createRule, deleteRule, getRules } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);
const valueLabel = (rule: AllocationRule) => rule.type === "FIXED" ? money(rule.value) : `${(rule.value / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 })}%`;

export default function AllocationsPage() {
  const router = useRouter();
  const [rules, setRules] = useState<AllocationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<AllocationRuleType>("FIXED");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    setRules(await getRules());
  }

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getRules().then(data => { if (active) setRules(data); })
      .catch(cause => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) { clearAccessToken(); router.replace("/login"); }
        else setError(cause instanceof Error ? cause.message : "Unable to load allocation rules.");
      }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const amount = Number(value);
    if (!name.trim() || !Number.isFinite(amount) || amount <= 0 || (type === "PERCENTAGE" && amount > 100)) {
      setError(type === "PERCENTAGE" ? "Enter a percentage greater than zero and no more than 100." : "Enter a name and a valid amount.");
      return;
    }
    setBusy(true);
    try {
      await createRule({ name: name.trim(), type, value: Math.round(amount * 100), priority: rules.length, enabled: true, destinationType: "LABEL", destinationReference: null });
      await refresh(); setName(""); setValue(""); setNotice("Rule saved to your allocation plan.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save this rule."); }
    finally { setBusy(false); }
  }

  async function remove(rule: AllocationRule) {
    setBusy(true); setError(""); setNotice("");
    try { await deleteRule(rule.id); await refresh(); setNotice(`${rule.name} removed.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to remove this rule."); }
    finally { setBusy(false); }
  }

  return <WorkspaceShell>
    <PageHeading eyebrow="SALARY MANAGEMENT" title="Allocations" description="Choose how an income amount is divided between your savings goals and planned destinations."/>
    {(error || notice) && <p className={error ? "error" : "feedback success-feedback"} role="status">{error || notice}</p>}
    <div className="twocol" style={{ marginTop: 24 }}>
      <section className="card"><div className="panel-heading"><b>Your rules</b><span>{rules.length} RULES</span></div>
        {loading ? <p className="muted">Loading rules…</p> : rules.length === 0 ? <div className="empty"><span>＋</span><div><b>No allocation rules yet</b><p>Create your first rule using the form.</p></div></div> : rules.map(rule => <div className="rule" key={rule.id}><span className="rule-icon">{rule.type === "FIXED" ? "₦" : "%"}</span><span className="rule-name"><b>{rule.name}</b><small>{rule.type === "FIXED" ? "Fixed amount" : "Percentage of income"} · {rule.enabled ? "Active" : "Paused"}</small></span><span className="rule-value"><b>{valueLabel(rule)}</b><small>Priority {rule.priority + 1}</small></span><button className="remove-rule" disabled={busy} onClick={() => void remove(rule)} aria-label={`Delete ${rule.name}`}>×</button></div>)}
      </section>
      <section className="card"><div className="panel-heading"><b>Add a rule</b><span>CONFIGURATION</span></div>
        <form className="rule-form" style={{ gridTemplateColumns: "1fr" }} onSubmit={submit}>
          <div><label htmlFor="rule-name">Destination label</label><input id="rule-name" required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="Emergency savings" /></div>
          <div><label htmlFor="rule-type">Rule type</label><select id="rule-type" value={type} onChange={e => setType(e.target.value as AllocationRuleType)}><option value="FIXED">Fixed amount (NGN)</option><option value="PERCENTAGE">Percentage of income</option></select></div>
          <div><label htmlFor="rule-value">{type === "FIXED" ? "Amount in naira" : "Percentage"}</label><input id="rule-value" type="number" min="0.01" step="0.01" required value={value} onChange={e => setValue(e.target.value)} /></div>
          <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save rule"}</button>
        </form>
        <p className="helper-text">This current API stores a destination label, not a verified bank beneficiary or wallet. No transfer is initiated by saving a rule.</p>
      </section>
    </div>
  </WorkspaceShell>;
}
