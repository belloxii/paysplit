"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { PageHeading } from "../../../components/ui/page-heading";
import {
  AdminPaymentOperation, AdminPaymentPage, AdminPaymentReconciliation, ApiError,
  getAdminPayments, getAdminPaymentReconciliation, reconcileAdminPayment,
} from "../../../lib/api";

const money = (minor: number, currency = "NGN") => new Intl.NumberFormat("en-NG", {
  style: "currency", currency, maximumFractionDigits: 2,
}).format(minor / 100);
const date = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short",
}).format(new Date(value));
const label = (value: string) => value.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

export default function AdminPaymentsPage() {
  const [data, setData] = useState<AdminPaymentPage | null>(null);
  const [summary, setSummary] = useState<AdminPaymentReconciliation | null>(null);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reconciling, setReconciling] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const [forbidden, setForbidden] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async (nextStatus = status, nextPage = page, nextQuery = appliedQuery, nextFrom = appliedFrom, nextTo = appliedTo) => {
    setLoading(true);
    setLoadError(""); setFilterError("");
    setForbidden(false);
    try {
      const [payments, reconciliation] = await Promise.all([
        getAdminPayments(nextStatus, nextPage, 20, nextQuery, nextFrom, nextTo),
        getAdminPaymentReconciliation(),
      ]);
      setData(payments);
      setSummary(reconciliation);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 403) setForbidden(true);
      else setLoadError(reason instanceof Error ? reason.message : "Unable to load payment operations.");
    } finally {
      setLoading(false);
    }
  }, [page, status, appliedQuery, appliedFrom, appliedTo]);

  useEffect(() => { void load(status, page); }, [load, page, status]);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Boolean(from) !== Boolean(to)) {
      setFilterError("Select both a start date and an end date.");
      return;
    }
    setAppliedQuery(query.trim());
    setAppliedFrom(from);
    setAppliedTo(to);
    setPage(0);
    await load(status, 0, query.trim(), from, to);
  }

  async function reconcile(payment: AdminPaymentOperation) {
    setReconciling(payment.id);
    setActionErrors({});
    setNotice("");
    try {
      const updated = await reconcileAdminPayment(payment.id);
      setNotice(`Provider verification completed: ${label(updated.reconciliationStatus)}.`);
      await load();
    } catch (reason) {
      setActionErrors(current => ({ ...current, [payment.id]: reason instanceof Error ? reason.message : "Provider reconciliation failed." }));
    } finally {
      setReconciling(null);
    }
  }

  return (
    <>
    <PageHeading eyebrow="RESTRICTED OPERATIONS" title="Payment operations"
      description="Investigate Flutterwave payment intents and compare provider-verified collections with PaySplit deposit records."
      action={<button className="secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Refresh</button>} />
    {forbidden ? <section className="card" role="alert">
      <div className="sectiontitle"><h3><ShieldCheck size={18}/> Administrator access required</h3></div>
      <p className="hint">This operational workspace is restricted to accounts with the ADMIN role. Access is enforced by the API, not by hiding the page in the browser.</p>
    </section> : <>
      {loadError && <p className="error" role="alert">{loadError}</p>}
      {notice && <p className="hint" role="status">{notice}</p>}
      <div className="stats">
        <article className="card"><div className="sectiontitle"><span>Customer payment intents</span></div><h2>{summary?.totalPaymentIntents ?? "—"}</h2><p className="hint">All hosted checkout attempts</p></article>
        <article className="card"><div className="sectiontitle"><span>Successful intents</span><CheckCircle2 size={18}/></div><h2>{summary?.successfulIntents ?? "—"}</h2><p className="hint">Provider-verified payments</p></article>
        <article className="card"><div className="sectiontitle"><span>Verified deposits</span></div><h2>{summary?.successfulFlutterwaveDeposits ?? "—"}</h2><p className="hint">Flutterwave deposits recorded</p></article>
        <article className="card"><div className="sectiontitle"><span>Missing deposit links</span><AlertTriangle size={18}/></div><h2>{summary?.successfulIntentsMissingDeposit ?? "—"}</h2><p className="hint">Successful intents needing investigation</p></article>
      </div>

      <section className="card" style={{marginTop:18}}>
        <div className="sectiontitle">
          <div><h3>Flutterwave payment ledger</h3><p className="hint">Local reconciliation is keyed by the immutable transaction reference.</p></div>
          <span className="badge pending">{data?.totalElements ?? 0} records</span>
        </div>
        <form onSubmit={search} className="actions" style={{margin:"16px 0",alignItems:"end",flexWrap:"wrap"}}>
          <label style={{display:"grid",gap:6,flex:"1 1 220px"}}>Search user or reference<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Name, email or transaction reference"/></label>
          <label style={{display:"grid",gap:6}}>Status<select id="payment-status" value={status} onChange={event => { setStatus(event.target.value); setPage(0); }}>
            <option value="">All statuses</option><option value="INITIATED">Initiated</option><option value="SUCCESSFUL">Successful</option><option value="FAILED">Failed</option>
          </select></label>
          <label style={{display:"grid",gap:6}}>From<input type="date" value={from} onChange={event=>setFrom(event.target.value)}/></label>
          <label style={{display:"grid",gap:6}}>To<input type="date" value={to} onChange={event=>setTo(event.target.value)}/></label>
          <button className="primary" type="submit">Apply filters</button>
        </form>
        {filterError && <p className="error" role="alert">{filterError}</p>}
        {loading ? <p className="hint">Loading payment records…</p> : data?.content.length ? <div className="tablewrap"><table>
          <thead><tr><th>Payment</th><th>Type</th><th>Amount</th><th>Provider status</th><th>Local reconciliation</th><th>Deposit record</th><th>Action</th></tr></thead>
          <tbody>{data.content.map(payment => <tr key={payment.id}>
            <td><b>{payment.txRef}</b><small className="subline">{date(payment.createdAt)}</small><small className="subline">Intent {payment.id.slice(0, 8)}</small></td>
            <td>{payment.adminInitiatedBy ? "Admin test pay-in" : "Customer checkout"}</td>
            <td>{money(payment.amountMinor, payment.currency)}</td>
            <td><span className="badge pending">{label(payment.status)}</span>{payment.providerTransactionId && <small className="subline">Provider ID: {payment.providerTransactionId}</small>}</td>
            <td><span className="badge pending">{label(payment.reconciliationStatus)}</span></td>
            <td>{payment.linkedDepositId ? <><b>{money(payment.linkedDepositAmountMinor ?? 0, payment.currency)}</b><small className="subline">{label(payment.linkedDepositStatus ?? "Unknown")} · {payment.linkedDepositId.slice(0, 8)}</small></> : <span className="hint">No linked deposit</span>}</td>
            <td><button className="secondary" disabled={!payment.providerTransactionId || reconciling === payment.id} onClick={() => void reconcile(payment)}>
              {reconciling === payment.id ? "Checking…" : "Reconcile"}
            </button>{actionErrors[payment.id] && <small className="error" role="alert">{actionErrors[payment.id]}</small>}</td>
          </tr>)}</tbody>
        </table></div> : <div className="empty">No payment intents found for this filter.</div>}
        {data && data.totalPages > 1 && <div className="actions" style={{justifyContent:"space-between",marginTop:16}}>
          <span className="hint">Page {data.page + 1} of {data.totalPages}</span>
          <div className="actions">
            <button className="secondary" disabled={page === 0 || loading} onClick={() => { const next = page - 1; setPage(next); void load(status, next); }}>Previous</button>
            <button className="secondary" disabled={page + 1 >= data.totalPages || loading} onClick={() => { const next = page + 1; setPage(next); void load(status, next); }}>Next</button>
          </div>
        </div>}
      </section>

      <section className="card" style={{marginTop:18}}>
        <h3>Reconciliation controls</h3>
        <p className="hint">Reconcile calls the Flutterwave server-side transaction verification endpoint using a provider transaction ID already stored against the payment intent. It does not accept an ID from the browser.</p>
        <p className="hint">A successful provider result is recorded through the existing idempotent deposit workflow. Repeating the check cannot credit the same payment twice.</p>
        <p className="hint">This console cannot create payments, mark payments successful by hand, edit wallet balances, issue refunds or initiate payouts.</p>
      </section>
    </>}
    </>
  );
}
