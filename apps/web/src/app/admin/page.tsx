"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowDownToLine, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { PageHeading } from "../../components/ui/page-heading";
import {
  AdminOverview, AdminUserPage, AdminRecentSalaryPaymentPage, ApiError,
  getAdminOverview, getAdminUsers, getAdminSalaryDeposits,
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
  const [salaryPayments, setSalaryPayments] = useState<AdminRecentSalaryPaymentPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [salaryPaymentsError, setSalaryPaymentsError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setSalaryPaymentsError("");
    setForbidden(false);
    const [summary, directory, payments] = await Promise.allSettled([
      getAdminOverview(), getAdminUsers("", 0, 5), getAdminSalaryDeposits(0, 5),
    ]);
    const failures: string[] = [];
    if (summary.status === "fulfilled") setOverview(summary.value);
    else {
      if (summary.reason instanceof ApiError && summary.reason.status === 403) setForbidden(true);
      else failures.push(summary.reason instanceof Error ? summary.reason.message : "Unable to load platform overview.");
    }
    if (directory.status === "fulfilled") setUsers(directory.value);
    else {
      if (directory.reason instanceof ApiError && directory.reason.status === 403) setForbidden(true);
      else failures.push(directory.reason instanceof Error ? directory.reason.message : "Unable to load users.");
    }
    if (payments.status === "fulfilled") setSalaryPayments(payments.value);
    else {
      if (payments.reason instanceof ApiError && payments.reason.status === 403) setForbidden(true);
      else setSalaryPaymentsError(payments.reason instanceof Error ? payments.reason.message : "Unable to load salary payments.");
    }
    if (failures.length) setError(failures.join(" "));
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  return (
    <>
    
      <PageHeading eyebrow="RESTRICTED OPERATIONS" title="Admin dashboard"
        description="Platform overview, salary collections and employee verification."
        action={<div className="actions">
          <Link className="secondary" href="/admin/kyc">KYC review queue</Link>
          <Link className="secondary" href="/admin/payments">Payment operations</Link>
          <Link className="secondary" href="/admin/salary-payins">Salary test runs</Link>
          <button className="secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Refresh</button>
        </div>} />
      {forbidden ? <section className="card" role="alert">
        <div className="sectiontitle"><h3><ShieldCheck size={18}/> Administrator access required</h3></div>
        <p className="hint">Your account does not have the ADMIN role. Ask an authorised operator to provision access through the secured database procedure. Public registration cannot grant administrator privileges.</p>
      </section> : <>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="stats">
          <article className="card"><div className="sectiontitle"><span>Total users</span><Users size={18}/></div><h2>{loading ? "—" : overview?.totalUsers ?? 0}</h2><p className="hint">Registered accounts</p></article>
          <article className="card"><div className="sectiontitle"><span>Verified users</span><ShieldCheck size={18}/></div><h2>{loading ? "—" : overview?.approvedUsers ?? 0}</h2><p className="hint">KYC approved</p></article>
          <article className="card"><div className="sectiontitle"><span>Pending verification</span><AlertTriangle size={18}/></div><h2>{loading ? "—" : overview?.pendingVerification ?? 0}</h2><p className="hint">Provider or manual review</p></article>
          <article className="card"><div className="sectiontitle"><span>Total salary paid</span><ArrowDownToLine size={18}/></div><h2>{loading ? "—" : money(overview?.verifiedSalaryTotalMinor ?? 0)}</h2><p className="hint">{overview?.salaryRecipients ?? 0} employees with confirmed salary pay-ins</p></article>
        </div>

        <div className="admin-overview-grid">
        <section className="card" style={{marginTop:18}}>
          <div className="sectiontitle">
            <div><h3>Recent salary payments</h3><p className="hint">Latest confirmed customer salary collections. Administrator test pay-ins are tracked separately.</p></div>
            <Link className="secondary" href="/admin/salary-transactions">View all salary transactions</Link><Link className="secondary" href="/admin/payments">Payment operations</Link>
          </div>
          {salaryPaymentsError ? <div className="empty"><p className="error" role="alert">Salary payments could not be loaded: {salaryPaymentsError}</p><button className="secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Retry</button></div> : loading ? <p className="hint">Loading recent salary payments…</p> : salaryPayments?.content.length ? <div className="tablewrap">
            <table><thead><tr><th>Employee</th><th>Pay ID</th><th>Status</th><th>Amount</th><th>Date</th><th>Action</th></tr></thead>
              <tbody>{salaryPayments.content.map(payment=><tr key={payment.depositId}>
                <td><b>{payment.userName}</b><small className="subline">{payment.userEmail}</small></td>
                <td>{payment.payId ?? payment.depositId.slice(0,8)}</td>
                <td><span className="badge success">{payment.status.replace(/_/g," ")}</span></td>
                <td>{money(payment.amountMinor)}</td>
                <td>{date(payment.receivedAt)}</td>
                <td><Link className="secondary" href={`/admin/users?query=${encodeURIComponent(payment.userEmail)}`}>View user</Link></td>
              </tr>)}</tbody>
            </table>
          </div> : <div className="empty">No confirmed salary payments yet.</div>}
        </section>

        <section className="card" style={{marginTop:18}}>
          <div className="sectiontitle">
            <div><h3>Recent users</h3><p className="hint">Newly registered employees and their verification and salary-account status.</p></div>
            <Link className="secondary" href="/admin/users">Manage users</Link>
          </div>
          {loading ? <p className="hint">Loading recent users…</p> : users?.content.length ? <div className="tablewrap">
            <table><thead><tr><th>Employee</th><th>Country</th><th>Date joined</th><th>Verification</th><th>Salary account</th><th>Action</th></tr></thead>
              <tbody>{users.content.map(user=><tr key={user.id}>
                <td><b>{user.fullName}</b><small className="subline">{user.email}</small></td>
                <td>{user.countryCode}</td>
                <td>{date(user.createdAt)}</td>
                <td><span className={user.kycStatus === "APPROVED" ? "badge" : user.kycStatus === "FAILED" || user.kycStatus === "REJECTED" ? "badge failed" : "badge pending"}>{user.kycStatus.replace(/_/g," ")}</span></td>
                <td>{user.salaryAccountBankName ? <>{user.salaryAccountBankName}<small className="subline">{user.salaryAccountMaskedNumber}</small></> : "Not provisioned"}</td>
                <td><Link className="secondary" href={`/admin/users?query=${encodeURIComponent(user.email)}`}>View user</Link></td>
              </tr>)}</tbody>
            </table>
          </div> : <div className="empty">No users have registered yet.</div>}
        </section>
        </div>
      </>}
    
    </>
  );
}
