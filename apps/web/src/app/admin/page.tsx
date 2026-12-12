"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { FormEvent } from "react";
import { Search, Users, ShieldCheck, CreditCard, ArrowDownToLine, AlertTriangle, RefreshCw } from "lucide-react";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
import {
  AdminOverview, AdminUserDetail, AdminUserPage, AdminUserSummary, ApiError,
  getAdminOverview, getAdminUsers, getAdminUser,
} from "../../lib/api";

const money = (minor: number) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", maximumFractionDigits: 2,
}).format(minor / 100);
const date = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short",
}).format(new Date(value));

export default function AdminPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserPage | null>(null);
  const [selected, setSelected] = useState<AdminUserDetail | null>(null);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  async function load(nextQuery = appliedQuery, nextPage = page) {
    setLoading(true); setError(""); setForbidden(false);
    try {
      const [summary, directory] = await Promise.all([
        getAdminOverview(), getAdminUsers(nextQuery, nextPage, 20),
      ]);
      setOverview(summary); setUsers(directory);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 403) setForbidden(true);
      else setError(reason instanceof Error ? reason.message : "Unable to load admin data.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    Promise.all([getAdminOverview(), getAdminUsers("", 0, 20)])
      .then(([summary, directory]) => {
        if (active) { setOverview(summary); setUsers(directory); }
      })
      .catch(reason => {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 403) setForbidden(true);
        else setError(reason instanceof Error ? reason.message : "Unable to load admin data.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAppliedQuery(query.trim()); setPage(0);
    await load(query.trim(), 0);
  }

  async function openUser(user: AdminUserSummary) {
    setSelected(null); setDetailLoading(true); setError("");
    try { setSelected(await getAdminUser(user.id)); }
    catch (reason) {
      if (reason instanceof ApiError && reason.status === 403) setForbidden(true);
      else setError(reason instanceof Error ? reason.message : "Unable to load user details.");
    } finally { setDetailLoading(false); }
  }

  return <WorkspaceShell>
    <PageHeading eyebrow="RESTRICTED OPERATIONS" title="Admin console" description="Platform-level visibility into onboarding, verified collections and payout operations." action={<div className="actions"><Link className="secondary" href="/admin/kyc">KYC review queue</Link><button className="secondary" onClick={() => void load()}><RefreshCw size={15}/> Refresh</button></div>}/>
    {forbidden ? <section className="card" role="alert"><div className="sectiontitle"><h3><ShieldCheck size={18}/> Administrator access required</h3></div><p className="hint">Your account does not have the ADMIN role. Ask an authorised operator to provision access through the secured database procedure. Public registration cannot grant administrator privileges.</p><p className="hint">This console is read-only; it cannot approve KYC, adjust balances or initiate transfers.</p></section> :
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="stats">
        <article className="card"><div className="sectiontitle"><span>Total users</span><Users size={18}/></div><h2>{loading ? "—" : overview?.totalUsers ?? 0}</h2><p className="hint">Registered accounts</p></article>
        <article className="card"><div className="sectiontitle"><span>KYC approved</span><ShieldCheck size={18}/></div><h2>{loading ? "—" : overview?.approvedUsers ?? 0}</h2><p className="hint">{overview?.unverifiedUsers ?? 0} not yet approved</p></article>
        <article className="card"><div className="sectiontitle"><span>Verified collections</span><ArrowDownToLine size={18}/></div><h2>{loading ? "—" : overview?.successfulDeposits ?? 0}</h2><p className="hint">{money(overview?.verifiedSalaryTotalMinor ?? 0)} confirmed</p></article>
        <article className="card"><div className="sectiontitle"><span>Transfers needing attention</span><AlertTriangle size={18}/></div><h2>{loading ? "—" : overview?.pendingTransfers ?? 0}</h2><p className="hint">{overview?.failedTransfers ?? 0} failed transfers</p></article>
      </div>

      <section className="card" style={{marginTop:18}}>
        <div className="sectiontitle"><div><h3>User directory</h3><p className="hint">Search by name or email. Select a user to inspect safe operational details.</p></div><span className="badge pending">{users?.totalElements ?? 0} accounts</span></div>
        <form onSubmit={search} className="actions" style={{margin:"16px 0"}}>
          <label className="searchbox" style={{display:"flex",alignItems:"center",gap:8,flex:1}}><Search size={17}/><input aria-label="Search users" placeholder="Search name or email" value={query} onChange={e=>setQuery(e.target.value)}/></label>
          <button className="primary" type="submit">Search</button>
        </form>
        {loading ? <p className="hint">Loading platform data…</p> : users?.content.length ? <div className="tablewrap"><table>
          <thead><tr><th>User</th><th>Registered</th><th>KYC</th><th>Temporary funding account</th><th> </th></tr></thead>
          <tbody>{users.content.map(user=><tr key={user.id}>
            <td><b>{user.fullName}</b><small className="subline">{user.email}</small></td>
            <td>{date(user.createdAt)}</td>
            <td><span className="badge pending">{user.kycStatus.replace(/_/g," ")}</span></td>
            <td>{user.temporaryFundingAccountRecordExists ? "Record exists" : "No record"}</td>
            <td><button className="secondary" onClick={()=>void openUser(user)}>Inspect</button></td>
          </tr>)}</tbody>
        </table></div> : <div className="empty">No users match this search.</div>}
        {users && users.totalPages > 1 && <div className="actions" style={{justifyContent:"space-between",marginTop:16}}>
          <span className="hint">Page {users.page+1} of {users.totalPages} · {users.totalElements} users</span>
          <div className="actions"><button className="secondary" disabled={page===0||loading} onClick={()=>{const p=page-1;setPage(p);void load(appliedQuery,p)}}>Previous</button><button className="secondary" disabled={page+1>=users.totalPages||loading} onClick={()=>{const p=page+1;setPage(p);void load(appliedQuery,p)}}>Next</button></div>
        </div>}
      </section>

      {detailLoading && <section className="card" style={{marginTop:18}}><p className="hint">Loading user details…</p></section>}
      {selected && <section className="card" style={{marginTop:18}}>
        <div className="sectiontitle"><div><h3>{selected.user.fullName}</h3><p className="hint">{selected.user.email} · {selected.user.id}</p></div><button className="secondary" onClick={()=>setSelected(null)}>Close</button></div>
        <div className="stats" style={{marginTop:14}}>
          <div><small className="hint">KYC status</small><b>{selected.user.kycStatus.replace(/_/g," ")}</b></div>
          <div><small className="hint">Temporary funding account record</small><b>{selected.user.temporaryFundingAccountRecordExists?"Record exists":"No record"}</b></div>
          <div><small className="hint">Registered</small><b>{date(selected.user.createdAt)}</b></div>
        </div>
        <h4 style={{marginTop:22}}>Wallet balances</h4>
        {selected.wallets.length ? <div className="tablewrap"><table><thead><tr><th>Wallet</th><th>Type</th><th>Balance</th></tr></thead><tbody>{selected.wallets.map(w=><tr key={w.id}><td>{w.name}</td><td>{w.type}</td><td>{money(w.balanceMinor)}</td></tr>)}</tbody></table></div>:<p className="hint">No wallets found.</p>}
        <h4 style={{marginTop:22}}>Recent deposits</h4>
        {selected.recentDeposits.length ? <div className="tablewrap"><table><thead><tr><th>Date</th><th>Source</th><th>Amount</th><th>Status</th></tr></thead><tbody>{selected.recentDeposits.map(d=><tr key={d.id}><td>{date(d.receivedAt)}</td><td>{d.source}</td><td>{money(d.amountMinor)}</td><td>{d.status}</td></tr>)}</tbody></table></div>:<p className="hint">No deposit records found.</p>}
        <h4 style={{marginTop:22}}>Recent transfers</h4>
        {selected.recentTransfers.length ? <div className="tablewrap"><table><thead><tr><th>Date</th><th>Reference</th><th>Amount</th><th>Status</th></tr></thead><tbody>{selected.recentTransfers.map(t=><tr key={t.id}><td>{date(t.createdAt)}</td><td>{t.reference}</td><td>{money(t.amountMinor)}</td><td>{t.status}</td></tr>)}</tbody></table></div>:<p className="hint">No transfer records found.</p>}
      </section>}
      <p className="hint" style={{marginTop:16}}>Operational safety: this view is read-only. KYC decisions, provider reconciliation, refunds and money movement remain in their dedicated verified workflows.</p>
    </>}
  </WorkspaceShell>;
}
