"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Search, ShieldCheck } from "lucide-react";
import {
  AdminRecentSalaryPaymentPage, AdminSalaryDepositDetail, ApiError,
  getAdminSalaryDeposit, getAdminSalaryDeposits,
} from "../../../lib/api";
import { PageHeading } from "../../../components/ui/page-heading";

const money = (minor: number, currency = "NGN") => new Intl.NumberFormat("en-NG", {
  style: "currency", currency, maximumFractionDigits: 2,
}).format(minor / 100);
const date = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short",
}).format(new Date(value));
const label = (value: string) => value.replace(/_/g, " ").toLowerCase().replace(/\\b\\w/g, c => c.toUpperCase());

export default function AdminSalaryTransactionsPage() {
  const [data, setData] = useState<AdminRecentSalaryPaymentPage | null>(null);
  const [detail, setDetail] = useState<AdminSalaryDepositDetail | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState({ query: "", status: "", from: "", to: "" });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(async (nextPage = page, filters = applied) => {
    setLoading(true); setLoadError(""); setForbidden(false);
    try {
      setData(await getAdminSalaryDeposits(nextPage, 20, filters.query, filters.status, filters.from, filters.to));
    } catch (cause) {
      if (cause instanceof ApiError && (cause.status === 401 || cause.status === 403)) setForbidden(true);
      else setLoadError(cause instanceof Error ? cause.message : "Unable to load salary transactions.");
    } finally { setLoading(false); }
  }, [page, applied]);

  useEffect(() => { void load(page); }, [load, page]);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Boolean(from) !== Boolean(to) || (from && to && from > to)) {
      setFilterError("Choose a valid start and end date.");
      return;
    }
    const filters = { query: query.trim(), status, from, to };
    setApplied(filters); setPage(0); setDetail(null);
    await load(0, filters);
  }

  async function inspect(id: string) {
    setDetailLoading(true); setDetailError("");
    try { setDetail(await getAdminSalaryDeposit(id)); }
    catch (cause) { setDetailError(cause instanceof Error ? cause.message : "Unable to load salary transaction details."); }
    finally { setDetailLoading(false); }
  }

  return (
    <>
    <PageHeading eyebrow="RESTRICTED OPERATIONS" title="Salary transactions"
      description="Search confirmed customer salary receipts and inspect their recorded split outcomes."
      action={<div className="actions"><Link className="secondary" href="/admin"><ArrowLeft size={15}/> Admin overview</Link><button className="secondary" onClick={() => void load(page)} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>} />
    {forbidden ? <section className="card" role="alert"><div className="sectiontitle"><h3><ShieldCheck size={18}/> Administrator access required</h3></div><p className="hint">This ledger is restricted to authorized administrators. The backend enforces the ADMIN role.</p></section> : <>
      {loadError && <p className="error" role="alert">{loadError}</p>}
      <section className="card" style={{marginTop:18}}>
        <form onSubmit={search} className="actions" style={{alignItems:"end",flexWrap:"wrap"}}>
          <label style={{display:"grid",gap:6,flex:"1 1 240px"}}><span>Search user or payment reference</span><span className="actions"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name, email or provider reference"/></span></label>
          <label style={{display:"grid",gap:6}}>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option value="SUCCESSFUL">Successful</option><option value="PENDING">Pending</option><option value="FAILED">Failed</option><option value="REVERSED">Reversed</option></select></label>
          <label style={{display:"grid",gap:6}}>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
          <label style={{display:"grid",gap:6}}>To<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
          <button className="primary" type="submit">Apply filters</button>
        </form>
        {filterError && <p className="error" role="alert">{filterError}</p>}
        <div className="sectiontitle" style={{marginTop:20}}><div><h3>Customer salary receipts</h3><p className="hint">Admin test pay-ins are intentionally separated from real customer salary receipts.</p></div><span className="badge pending">{data?.totalElements ?? 0} records</span></div>
        {loading ? <p className="hint">Loading salary transactions…</p> : data?.content.length ? <div className="tablewrap"><table>
          <thead><tr><th>Employee</th><th>Provider reference</th><th>Amount</th><th>Status</th><th>Received</th><th> </th></tr></thead>
          <tbody>{data.content.map(item=><tr key={item.depositId}>
            <td><b>{item.userName}</b><small className="subline">{item.userEmail}</small></td>
            <td>{item.payId ?? item.depositId}</td><td>{money(item.amountMinor,item.currency)}</td>
            <td><span className={item.status==="SUCCESSFUL"?"badge success":"badge pending"}>{label(item.status)}</span></td>
            <td>{date(item.receivedAt)}</td>
            <td><button className="secondary" onClick={()=>void inspect(item.depositId)}>Inspect</button></td>
          </tr>)}</tbody>
        </table></div> : <div className="empty">No salary transactions match these filters.</div>}
        {data && data.totalPages>1 && <div className="actions" style={{justifyContent:"space-between",marginTop:16}}>
          <span className="hint">Page {data.page+1} of {data.totalPages}</span>
          <div className="actions"><button className="secondary" disabled={page===0||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="secondary" disabled={page+1>=data.totalPages||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div>
        </div>}
      </section>
      {detailLoading && <section className="card" style={{marginTop:18}}>Loading transaction details…</section>}
      {detailError && <section className="card" style={{marginTop:18}}><p className="error" role="alert">{detailError}</p></section>}
      {detail && <section className="card" style={{marginTop:18}}>
        <div className="sectiontitle"><div><h3>Salary transaction details</h3><p className="hint">{detail.payment.userName} · {detail.payment.userEmail} · {detail.payment.payId ?? detail.payment.depositId}</p></div><button className="secondary" onClick={()=>setDetail(null)}>Close</button></div>
        <div className="stats" style={{marginTop:14}}>
          <div><small className="hint">Confirmed receipt</small><b>{money(detail.payment.amountMinor,detail.payment.currency)}</b></div>
          <div><small className="hint">Status</small><b>{label(detail.payment.status)}</b></div>
          <div><small className="hint">Allocated</small><b>{money(detail.allocatedMinor,detail.payment.currency)}</b></div>
          <div><small className="hint">Remaining</small><b>{money(detail.remainingMinor,detail.payment.currency)}</b></div>
          <div><small className="hint">Split outcome</small><b>{label(detail.splitStatus)}</b></div>
          <div><small className="hint">Received</small><b>{date(detail.payment.receivedAt)}</b></div>
        </div>
        <h4 style={{marginTop:22}}>Allocation results</h4>
        {detail.allocations.length ? <div className="tablewrap"><table><thead><tr><th>Destination</th><th>Type</th><th>Allocated</th><th>Status</th><th>Transfer reference</th></tr></thead><tbody>{detail.allocations.map((item,index)=><tr key={item.ruleId??index}><td>{item.destinationName}</td><td>{item.destinationType}</td><td>{money(item.amountMinor,item.currency)}</td><td>{label(item.status)}</td><td>{item.transferId??"—"}</td></tr>)}</tbody></table></div> : <p className="hint">No allocation entries are recorded for this receipt.</p>}
        <h4 style={{marginTop:22}}>Skipped rules</h4>
        {detail.skippedRules.length ? <div className="tablewrap"><table><thead><tr><th>Rule</th><th>Requested</th><th>Reason</th></tr></thead><tbody>{detail.skippedRules.map((item,index)=><tr key={item.ruleId||index}><td>{item.name}</td><td>{money(item.requestedAmountMinor,detail.payment.currency)}</td><td>{item.reason}</td></tr>)}</tbody></table></div> : <p className="hint">No rules were skipped.</p>}
      </section>}
    </>}
    </>
  );
}
