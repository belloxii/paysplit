"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import { AdminSalaryPayIn, AdminSalaryPayInPage, ApiError, getAdminSalaryPayIns } from "../../../lib/api";
import { PageHeading } from "../../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", maximumFractionDigits: 2,
}).format(minor / 100);
const date = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short",
}).format(new Date(value));
const label = (value: string) => value.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

export default function AdminSalaryPayInsPage() {
  const [data, setData] = useState<AdminSalaryPayInPage | null>(null);
  const [selected, setSelected] = useState<AdminSalaryPayIn | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(async (nextPage = page) => {
    setLoading(true);
    setError("");
    setForbidden(false);
    try {
      setData(await getAdminSalaryPayIns(nextPage, 20));
    } catch (cause) {
      if (cause instanceof ApiError && (cause.status === 401 || cause.status === 403)) setForbidden(true);
      else setError(cause instanceof Error ? cause.message : "Unable to load salary test runs.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { void load(page); }, [load, page]);

  return (
    <>
    
      <PageHeading eyebrow="RESTRICTED OPERATIONS" title="Salary test runs"
        description="Audit administrator-initiated sandbox salary payments and inspect the confirmed split outcomes."
        action={<div className="actions"><Link className="secondary" href="/admin"><ArrowLeft size={15}/> Admin console</Link><button className="secondary" onClick={() => void load(page)} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>} />
      {forbidden ? <section className="card" role="alert">
        <div className="sectiontitle"><h3><ShieldCheck size={18}/> Administrator access required</h3></div>
        <p className="hint">Only authorized administrators can inspect salary test runs.</p>
      </section> : <>
        {error && <section className="card" style={{marginTop:18}}><p className="error" role="alert">{error}</p><button className="secondary" onClick={() => void load(page)} disabled={loading}><RefreshCw size={15}/> Retry loading runs</button></section>}
        <section className="card" style={{marginTop:18}}>
          <div className="sectiontitle"><div><h3>Administrator salary pay-ins</h3><p className="hint">These records are separated from ordinary customer salary receipts and excluded from live salary totals.</p></div><span className="badge pending">{data?.totalElements ?? 0} runs</span></div>
          {loading ? <p className="hint">Loading salary test runs…</p> : data?.content.length ? <div className="tablewrap">
            <table><thead><tr><th>Target user</th><th>Reference</th><th>Amount</th><th>Provider status</th><th>Split status</th><th>Date</th><th> </th></tr></thead>
              <tbody>{data.content.map(run=><tr key={run.payment.id}>
                <td><b>{run.targetUserName}</b><small className="subline">{run.targetUserEmail}</small><small className="subline">By {run.initiatedByAdminName}</small></td>
                <td>{run.payment.txRef}</td>
                <td>{money(run.payment.amountMinor)}</td>
                <td>{label(run.payment.status)}</td>
                <td>{label(run.runStatus)}</td>
                <td>{date(run.payment.createdAt)}</td>
                <td><button className="secondary" onClick={()=>setSelected(run)}>Breakdown</button></td>
              </tr>)}</tbody>
            </table>
          </div> : <div className="empty">No administrator salary test runs have been created.</div>}
          {data && data.totalPages > 1 && <div className="actions" style={{justifyContent:"space-between",marginTop:16}}>
            <span className="hint">Page {data.page+1} of {data.totalPages}</span>
            <div className="actions"><button className="secondary" disabled={page===0||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="secondary" disabled={page+1>=data.totalPages||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div>
          </div>}
        </section>
        {selected && <section className="card" style={{marginTop:18}}>
          <div className="sectiontitle"><div><h3>Split breakdown</h3><p className="hint">{selected.targetUserName} · {selected.payment.txRef} · Initiated by {selected.initiatedByAdminName} ({selected.initiatedByAdminEmail})</p></div><button className="secondary" onClick={()=>setSelected(null)}>Close</button></div>
          <div className="stats" style={{marginTop:14}}>
            <div><small className="hint">Provider status</small><b>{label(selected.payment.status)}</b></div>
            <div><small className="hint">Split status</small><b>{label(selected.runStatus)}</b></div>
            <div><small className="hint">Confirmed amount</small><b>{money(selected.payment.linkedDepositAmountMinor ?? 0)}</b></div>
            <div><small className="hint">Allocated</small><b>{money(selected.totalAllocatedMinor)}</b></div>
            <div><small className="hint">Remaining</small><b>{money(selected.remainingMinor)}</b></div>
          </div>
          <h4 style={{marginTop:22}}>Allocation results</h4>
          {selected.allocations.length ? <div className="tablewrap"><table><thead><tr><th>Destination</th><th>Type</th><th>Amount</th><th>Status</th><th>Transfer</th></tr></thead><tbody>{selected.allocations.map((item,index)=><tr key={item.ruleId ?? index}><td>{item.destinationName}</td><td>{item.destinationType}</td><td>{money(item.amountMinor)}</td><td>{label(item.status)}</td><td>{item.transferId ?? "—"}</td></tr>)}</tbody></table></div> : <p className="hint">No allocation entries are available yet. The payment may still be awaiting provider confirmation.</p>}

          <h4 style={{marginTop:22}}>Rules skipped</h4>
          {selected.skippedRules.length ? <div className="tablewrap"><table><thead><tr><th>Rule</th><th>Requested</th><th>Reason</th></tr></thead><tbody>{selected.skippedRules.map((item,index)=><tr key={item.ruleId || index}><td>{item.name}</td><td>{money(item.requestedAmountMinor)}</td><td>{item.reason}</td></tr>)}</tbody></table></div> : <p className="hint">No rules were skipped in this run.</p>}
          <p className="hint" style={{marginTop:14}}>A hosted checkout is not a confirmed salary receipt. The payment and split statuses shown here are based on the provider verification and PaySplit allocation records.</p>
        </section>}
      </>}
    
    </>
  );
}
