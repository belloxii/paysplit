"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { FormEvent } from "react";
import { Search, Users, ShieldCheck, ArrowDownToLine, AlertTriangle, RefreshCw, UserRound, MapPin, CalendarDays, Wallet, GitBranch, CalendarClock, Eye } from "lucide-react";
import { PageHeading } from "../../../components/ui/page-heading";
import {
  AdminOverview, AdminUserDetail, AdminUserPage, AdminUserSummary, AdminUserWalletActivityPage, ApiError,
  getAdminOverview, getAdminUsers, getAdminUser, getAdminUserWalletActivity, createAdminSalaryPayIn,
  revokeAdminUserKycApproval,
} from "../../../lib/api";

const money = (minor: number) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", maximumFractionDigits: 2,
}).format(minor / 100);
const checkLabel = (value: boolean | null) => value === true ? "Passed" : value === false ? "Needs review" : "Unavailable";
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string | null | undefined) => {
  const value = code?.trim();
  if (!value) return "Unknown";

  // Region display names accept ISO 3166-1 alpha-2 codes, not names,
  // currencies, or three-letter country identifiers.
  const normalized = value.toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) return value;

  try {
    return regionNames.of(normalized) ?? value;
  } catch {
    return value;
  }
};
const date = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short",
}).format(new Date(value));

export default function AdminPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserPage | null>(null);

  const [selected, setSelected] = useState<AdminUserDetail | null>(null);
  const [detailTab, setDetailTab] = useState("TRANSACTIONS");
  const [statusFilter, setStatusFilter] = useState("");
  const [showPayInForm, setShowPayInForm] = useState(false);
  const [payInFromRow, setPayInFromRow] = useState(false);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [payInError, setPayInError] = useState("");
  const [walletActivityError, setWalletActivityError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [payInAmount, setPayInAmount] = useState("");
  const [payInLoading, setPayInLoading] = useState(false);
  const [walletActivity, setWalletActivity] = useState<AdminUserWalletActivityPage | null>(null);
  const [walletActivityPage, setWalletActivityPage] = useState(0);
  const [walletActivityQuery, setWalletActivityQuery] = useState("");
  const [walletActivityType, setWalletActivityType] = useState("");
  const [ruleQuery, setRuleQuery] = useState("");
  const [ruleStatus, setRuleStatus] = useState("ALL");
  const [beneficiaryQuery, setBeneficiaryQuery] = useState("");
  const [beneficiaryStatus, setBeneficiaryStatus] = useState("ALL");
  const [revocationReason, setRevocationReason] = useState("");
  const [revocationBusy, setRevocationBusy] = useState(false);
  const [revocationError, setRevocationError] = useState("");
  const [revocationNotice, setRevocationNotice] = useState("");

  async function load(nextQuery = appliedQuery, nextPage = page) {
    setLoading(true); setLoadError(""); setForbidden(false);
    try {
      const [summary, directory] = await Promise.all([
        getAdminOverview(), getAdminUsers(nextQuery, nextPage, 20, statusFilter),
      ]);
      setOverview(summary); setUsers(directory);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 403) setForbidden(true);
      else setLoadError(reason instanceof Error ? reason.message : "Unable to load admin data.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    const initialQuery = new URLSearchParams(window.location.search).get("query") ?? "";
    if (initialQuery) { setQuery(initialQuery); setAppliedQuery(initialQuery); }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getAdminOverview(), getAdminUsers(appliedQuery, 0, 20, statusFilter)])
      .then(([summary, directory]) => {
        if (active) { setOverview(summary); setUsers(directory); }
      })
      .catch(reason => {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 403) setForbidden(true);
        else setLoadError(reason instanceof Error ? reason.message : "Unable to load admin data.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, appliedQuery]);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAppliedQuery(query.trim()); setPage(0);

  }

  useEffect(() => {
    if (!selected || (detailTab !== "WALLETS" && detailTab !== "TRANSACTIONS")) return;
    let active = true;
    getAdminUserWalletActivity(selected.user.id, walletActivityPage, 10,
      walletActivityQuery, walletActivityType)
      .then(result => { if (active) setWalletActivity(result); })
      .catch(reason => { if (active) setWalletActivityError(reason instanceof Error ? reason.message : "Unable to load wallet activity."); });
    return () => { active = false; };
  }, [selected?.user.id, detailTab, walletActivityPage, walletActivityQuery, walletActivityType]);


  async function openUser(user: AdminUserSummary, openPayIn = false) {
    setSelected(null);
    setWalletActivity(null); setWalletActivityPage(0); setWalletActivityQuery(""); setWalletActivityType(""); setRuleQuery(""); setRuleStatus("ALL"); setBeneficiaryQuery(""); setBeneficiaryStatus("ALL");
    setDetailTab("TRANSACTIONS"); setPayInAmount(""); setShowPayInForm(openPayIn); setPayInFromRow(openPayIn); setDetailLoading(true); setDetailError(""); setPayInError(""); setWalletActivityError("");
    try {
      const detail = await getAdminUser(user.id);
      // Older or partially populated API responses may omit collection fields.
      // Normalize them once so every admin detail tab can safely render.
      setSelected({
        ...detail,
        wallets: Array.isArray(detail.wallets) ? detail.wallets : [],
        walletActivity: Array.isArray(detail.walletActivity) ? detail.walletActivity : [],
        beneficiaries: Array.isArray(detail.beneficiaries) ? detail.beneficiaries : [],
        rules: Array.isArray(detail.rules) ? detail.rules : [],
        splitRuns: Array.isArray(detail.splitRuns)
          ? detail.splitRuns.map(run => ({
              ...run,
              allocations: Array.isArray(run.allocations) ? run.allocations : [],
              skippedRules: Array.isArray(run.skippedRules) ? run.skippedRules : [],
            }))
          : [],
        recentDeposits: Array.isArray(detail.recentDeposits) ? detail.recentDeposits : [],
        recentTransfers: Array.isArray(detail.recentTransfers) ? detail.recentTransfers : [],
      });
    }
    catch (reason) {
      if (reason instanceof ApiError && reason.status === 403) setForbidden(true);
      else setDetailError(reason instanceof Error ? reason.message : "Unable to load user details.");
    } finally { setDetailLoading(false); }
  }


  async function revokeKycApproval() {
    if (!selected) return;
    const reason = revocationReason.trim();
    if (!reason) { setRevocationError("Enter a reason before revoking this approval."); return; }
    if (reason.length > 1000) { setRevocationError("The reason must be 1,000 characters or fewer."); return; }
    setRevocationBusy(true);
    setRevocationError("");
    setRevocationNotice("");
    try {
      const result = await revokeAdminUserKycApproval(selected.user.id, reason);
      setSelected(current => current ? {
        ...current,
        user: { ...current.user, kycStatus: "REVOKED" },
        kycReview: current.kycReview ? {
          ...current.kycReview,
          status: result.status,
          reviewedAt: result.revokedAt,
          reviewedBy: result.revokedBy,
          reviewReason: result.reason,
        } : current.kycReview,
      } : current);
      setRevocationReason("");
      setRevocationNotice("KYC approval revoked. Restricted financial operations are now blocked until the user completes verification again.");
      await load();
    } catch (reason) {
      setRevocationError(reason instanceof Error ? reason.message : "Unable to revoke this KYC approval.");
    } finally {
      setRevocationBusy(false);
    }
  }
  function amountToMinor(value: string): number | null {
    if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
    const [whole, fraction = ""] = value.trim().split(".");
    const amount = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
    return Number.isSafeInteger(amount) && amount >= 100 ? amount : null;
  }

  async function startSalaryPayIn() {
    if (!selected) return;
    const amountMinor = amountToMinor(payInAmount);
    if (amountMinor === null) {
      setPayInError("Enter a valid salary test amount of at least ₦1.00.");
      return;
    }
    setPayInLoading(true);
    setPayInError("");
    try {
      const checkout = await createAdminSalaryPayIn(selected.user.id, amountMinor, crypto.randomUUID());
      if (!checkout.checkoutUrl) throw new Error("Flutterwave did not return a checkout URL.");
      window.location.assign(checkout.checkoutUrl);
    } catch (reason) {
      setPayInError(reason instanceof Error ? reason.message : "Unable to start the salary test pay-in.");
      setPayInLoading(false);
    }
  }




  function closePayIn() {
    setShowPayInForm(false); setPayInError(""); setPayInAmount("");
    if (payInFromRow) setSelected(null);
  }

  const visibleRules = selected?.rules.filter(rule =>
    (ruleStatus === "ALL" || (ruleStatus === "ACTIVE" ? rule.enabled : !rule.enabled))
    && [rule.name, rule.destinationType, rule.destinationReference ?? ""]
      .some(value => value.toLowerCase().includes(ruleQuery.toLowerCase()))
  ) ?? [];

  const visibleBeneficiaries = selected?.beneficiaries.filter(item => {
    const linkedRule = selected.rules.find(rule =>
      rule.destinationType === "BENEFICIARY" && rule.destinationReference === item.id
    );
    const statusMatches = beneficiaryStatus === "ALL"
      || (beneficiaryStatus === "ACTIVE" && Boolean(linkedRule?.enabled))
      || (beneficiaryStatus === "PAUSED" && Boolean(linkedRule && !linkedRule.enabled));
    const queryMatches = [item.accountName, item.bankName, item.category, item.maskedAccountNumber]
      .some(value => value.toLowerCase().includes(beneficiaryQuery.toLowerCase()));
    return statusMatches && queryMatches;
  }) ?? [];

  return (
    <>
    <PageHeading eyebrow="RESTRICTED OPERATIONS" title="Manage users" description="Search employees, inspect verification and salary information, and initiate eligible sandbox salary pay-ins." action={<div className="actions"><Link className="secondary" href="/admin/kyc">KYC review queue</Link><Link className="secondary" href="/admin/salary-transactions">Salary transactions</Link><Link className="secondary" href="/admin/salary-payins">Salary test runs</Link><Link className="secondary" href="/admin/payments">Payment operations</Link><button className="secondary" onClick={() => void load()}><RefreshCw size={15}/> Refresh</button></div>}/>
    {forbidden ? <section className="card" role="alert"><div className="sectiontitle"><h3><ShieldCheck size={18}/> Administrator access required</h3></div><p className="hint">Your account does not have the ADMIN role. Ask an authorised operator to provision access through the secured database procedure. Public registration cannot grant administrator privileges.</p><p className="hint">KYC decisions and payment reconciliation use dedicated audited workflows. Salary pay-ins are sandbox-only and require an eligible user.</p></section> :
    <>
      {loadError && <p className="error" role="alert">{loadError}</p>}
      <div className="stats">
        <article className="card"><div className="sectiontitle"><span>Total users</span><Users size={18}/></div><h2>{loading ? "—" : overview?.totalUsers ?? 0}</h2><p className="hint">Registered accounts</p></article>
        <article className="card"><div className="sectiontitle"><span>Verified users</span><ShieldCheck size={18}/></div><h2>{loading ? "—" : overview?.approvedUsers ?? 0}</h2><p className="hint">KYC approved</p></article>
        <article className="card"><div className="sectiontitle"><span>Pending verification</span><AlertTriangle size={18}/></div><h2>{loading ? "—" : overview?.pendingVerification ?? 0}</h2><p className="hint">Awaiting provider or manual review</p></article>
        <article className="card"><div className="sectiontitle"><span>Total salary paid</span><ArrowDownToLine size={18}/></div><h2>{loading ? "—" : money(overview?.verifiedSalaryTotalMinor ?? 0)}</h2><p className="hint">{overview?.salaryRecipients ?? 0} employees with confirmed pay-ins</p></article>
      </div>


      <section id="users" className="card" style={{marginTop:18}}>
        <div className="sectiontitle"><div><h3>User directory</h3><p className="hint">Search by name or email. Select a user to inspect safe operational details.</p></div><span className="badge pending">{users?.totalElements ?? 0} accounts</span></div>
        <form onSubmit={search} className="admin-user-search-form">
          <label className="admin-user-search-field">
            <Search size={18} aria-hidden="true"/>
            <input
              aria-label="Search users"
              placeholder="Search by name or email"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </label>
          <button className="primary" type="submit">
            <Search size={15} aria-hidden="true"/> Search
          </button>
          <select
            aria-label="Filter verification status"
            value={statusFilter}
            onChange={event => { setStatusFilter(event.target.value); setPage(0); }}
          >
            <option value="">All users</option>
            <option value="VERIFIED">Verified</option>
            <option value="UNVERIFIED">Unverified</option>
          </select>
        </form>
        {loading ? <p className="hint">Loading platform data…</p> : users?.content.length ? <div className="tablewrap"><table>
          <thead><tr><th>Employee</th><th>Country</th><th>Date joined</th><th>Verification</th><th>Salary account</th><th>Available balance</th><th>Savings balance</th><th>Total salary paid</th><th>Pay date</th><th>Salary amount</th><th>Action</th></tr></thead>
          <tbody>{users.content.map(user=><tr key={user.id}>
            <td><b>{user.fullName}</b><small className="subline">{user.email}</small></td>
            <td>{countryName(user.countryCode)}</td>
            <td>{date(user.createdAt)}</td>
            <td><span className={user.kycStatus === "APPROVED" ? "badge" : user.kycStatus === "FAILED" || user.kycStatus === "REJECTED" ? "badge failed" : "badge pending"}>{user.kycStatus.replace(/_/g," ")}</span></td>
            <td>{user.salaryAccountBankName ? <><b>{user.salaryAccountBankName}</b><small className="subline">{user.salaryAccountMaskedNumber} · {user.salaryAccountStatus}</small></> : "Not provisioned"}</td>
            <td>{money(user.availableBalanceMinor)}</td>
            <td>{money(user.savingsBalanceMinor)}</td>
            <td>{money(user.totalSalaryPaidMinor)}</td>
            <td>{user.expectedSalaryDate ?? "—"}</td>
            <td>{user.expectedSalaryAmountMinor == null ? "—" : money(user.expectedSalaryAmountMinor)}</td>
            <td><div className="actions"><button type="button" className="secondary" aria-label={`Inspect ${user.fullName}`} title={`Inspect ${user.fullName}`} onClick={()=>void openUser(user)}><Eye size={16} aria-hidden="true"/></button><button className="primary" disabled={!user.eligibleForAdminPayIn} title={user.eligibilityReason ?? "Initiate sandbox salary pay-in"} onClick={()=>void openUser(user,true)}>Pay salary</button></div></td>
          </tr>)}</tbody>
        </table></div> : <div className="empty">No users match this search.</div>}
        {users && users.totalPages > 1 && <div className="actions" style={{justifyContent:"space-between",marginTop:16}}>
          <span className="hint">Page {users.page+1} of {users.totalPages} · {users.totalElements} users</span>
          <div className="actions"><button className="secondary" disabled={page===0||loading} onClick={()=>{const p=page-1;setPage(p);void load(appliedQuery,p)}}>Previous</button><button className="secondary" disabled={page+1>=users.totalPages||loading} onClick={()=>{const p=page+1;setPage(p);void load(appliedQuery,p)}}>Next</button></div>
        </div>}
      </section>

      {detailLoading && <div className="admin-user-modal-backdrop" role="presentation">
        <section className="admin-user-modal admin-user-modal-loading" role="dialog" aria-modal="true" aria-label="Loading user details">
          <RefreshCw size={20} className="admin-user-modal-spinner"/>
          <p className="hint">Loading user details…</p>
        </section>
      </div>}
      {selected && showPayInForm && <div className="admin-user-modal-backdrop" onMouseDown={event => {
        if (event.target === event.currentTarget && !payInLoading) closePayIn();
      }}>
        <section className="card admin-user-modal admin-payin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-payin-title">
          <header className="admin-modal-header">
            <div><h3 id="admin-payin-title">Pay salary</h3><p className="hint">Flutterwave test checkout only</p></div>
            <button type="button" className="secondary" disabled={payInLoading} onClick={closePayIn}>Close</button>
          </header>
          <dl className="admin-detail-list admin-payin-summary">
            <div><dt>Employee</dt><dd>{selected.user.fullName}<small>{selected.user.email}</small></dd></div>
            <div><dt>Salary account</dt><dd>{selected.salaryAccount ? <>{selected.salaryAccount.bankName}<small>{selected.salaryAccount.maskedAccountNumber} · {selected.salaryAccount.status}</small></> : "Not provisioned"}</dd></div>
          </dl>
          <form onSubmit={event => { event.preventDefault(); void startSalaryPayIn(); }}>
            <label htmlFor="admin-salary-amount">Salary amount (NGN)</label>
            <input id="admin-salary-amount" inputMode="decimal" autoFocus value={payInAmount} onChange={event=>setPayInAmount(event.target.value)} placeholder="e.g. 250000.00"/>
            <div className="admin-payin-presets" role="group" aria-label="Quick amounts">
              {[200000, 500000, 750000].map(value => <button key={value} type="button" className={payInAmount === String(value) ? "active" : ""} aria-pressed={payInAmount === String(value)} disabled={payInLoading} onClick={() => { setPayInAmount(String(value)); setPayInError(""); }}>₦{value.toLocaleString("en-NG")}</button>)}
            </div>
            <p className="hint">The verified payment follows this employee&apos;s normal split rules.</p>
            {payInError && <p className="error" role="alert">{payInError}</p>}
            <div className="admin-modal-footer">
              <button type="button" className="secondary" disabled={payInLoading} onClick={closePayIn}>Cancel</button>
              <button type="submit" className="primary" disabled={payInLoading||!payInAmount.trim()}>{payInLoading ? "Preparing checkout…" : "Continue to checkout"}</button>
            </div>
          </form>
        </section>
      </div>}
      {selected && !showPayInForm && <div className="admin-user-modal-backdrop" onMouseDown={event => {
        if (event.target === event.currentTarget) setSelected(null);
      }}>
      <section className="card admin-user-modal" role="dialog" aria-modal="true" aria-labelledby="admin-user-modal-title">
        <header className="admin-modal-header">
          <div className="admin-user-modal-heading"><h3 id="admin-user-modal-title">User profile</h3><p className="hint">Account overview and financial activity</p></div>
          <div className="actions"><button type="button" className="primary" disabled={!selected.user.eligibleForAdminPayIn} title={selected.user.eligibilityReason ?? "Initiate sandbox salary pay-in"} onClick={()=>{setPayInFromRow(false);setPayInError("");setShowPayInForm(true);}}>Pay salary</button><button type="button" className="secondary" onClick={()=>setSelected(null)}>Close</button></div>
        </header>
        {detailError && <p className="error" role="alert">{detailError}</p>}
        <section className="admin-user-profile-card" aria-label="Employee profile">
          <div className="admin-user-avatar" aria-hidden="true">{selected.user.fullName.trim().split(/\\s+/).slice(0,2).map(part=>part[0] ?? "").join("").toUpperCase() || <UserRound size={24}/>}</div>
          <div className="admin-user-profile-main">
            <div className="admin-user-profile-name">
              <h3>{selected.user.fullName}</h3>
              <span className={selected.user.kycStatus==="APPROVED" ? "badge success" : selected.user.kycStatus==="FAILED" || selected.user.kycStatus==="REJECTED" ? "badge failed" : "badge pending"}>{selected.user.kycStatus.replace(/_/g," ")}</span>
            </div>
            <p className="admin-user-profile-email">{selected.user.email}</p>
            <div className="admin-user-profile-meta">
              <span><MapPin size={14}/>{countryName(selected.user.countryCode)}</span>
              <span><CalendarDays size={14}/>Joined {date(selected.user.createdAt)}</span>
            </div>
          </div>
        </section>
        <div className="stats admin-modal-stats admin-user-profile-stats">
          <article className="card">
            <div className="admin-profile-stat-heading"><span>Active wallets</span><Wallet size={17}/></div>
            <strong>{selected.wallets.filter(wallet=>wallet.type==="SAVINGS").length}</strong>
            <small className="hint">Cumulative balance: {money(selected.wallets.filter(wallet=>wallet.type==="SAVINGS").reduce((total,wallet)=>total+wallet.balanceMinor,0))}</small>
          </article>
          <article className="card">
            <div className="admin-profile-stat-heading"><span>Saved beneficiaries</span><Users size={17}/></div>
            <strong>{selected.beneficiaries.length}</strong>
            <small className="hint">Across {new Set(selected.beneficiaries.map(item=>item.category).filter(Boolean)).size} categories</small>
          </article>
          <article className="card">
            <div className="admin-profile-stat-heading"><span>Active split rules</span><GitBranch size={17}/></div>
            <strong>{selected.rules.filter(rule=>rule.enabled).length}</strong>
            <small className="hint">Currently enabled rules</small>
          </article>
          <article className="card">
            <div className="admin-profile-stat-heading"><span>Expected salary date</span><CalendarClock size={17}/></div>
            <strong>{selected.user.expectedSalaryDate ?? "Not set"}</strong>
            <small className="hint">Monthly salary schedule</small>
          </article>
        </div>
        <div className="admin-modal-account">
          <div><b>Salary collection account</b><p className="hint">{selected.salaryAccount ? selected.salaryAccount.bankName + " · " + selected.salaryAccount.maskedAccountNumber + " · " + selected.salaryAccount.status : "No static salary collection account is provisioned."}</p></div>
        </div>
        <div className="admin-detail-tabs" role="tablist" aria-label="User details">
          {([
            {value:"TRANSACTIONS",label:"Transactions"},{value:"SPLIT_RULES",label:"Split"},
            {value:"WALLETS",label:"Wallets"},{value:"BENEFICIARIES",label:"Beneficiary"},
            {value:"PROFILE",label:"Profile & verification"},
          ] as const).map(tab=><button key={tab.value} type="button" role="tab" aria-selected={detailTab===tab.value}
            className={detailTab===tab.value ? "active" : ""} onClick={()=>setDetailTab(tab.value)}>{tab.label}</button>)}
        </div>
        {detailTab === "PROFILE" && <>
          <h4>Profile</h4>
          <dl className="admin-detail-list">
            <div><dt>Full name</dt><dd>{selected.user.fullName}</dd></div>
            <div><dt>Email</dt><dd>{selected.user.email}</dd></div>
            <div><dt>Phone</dt><dd>{selected.user.phone ?? "Not provided"}</dd></div>
            <div><dt>Country</dt><dd>{countryName(selected.user.countryCode)}</dd></div>
            <div><dt>Salary account</dt><dd>{selected.salaryAccount ? selected.salaryAccount.bankName + " · " + selected.salaryAccount.maskedAccountNumber : "Not provisioned"}</dd></div>
            <div><dt>Account ID</dt><dd>{selected.user.id}</dd></div>
          </dl>
          <h4>Identity verification</h4>
          {selected.kycReview ? <dl className="admin-detail-list">
            <div><dt>Status</dt><dd>{selected.kycReview.status.replace(/_/g," ")}</dd></div>
            <div><dt>Provider status</dt><dd>{selected.kycReview.providerStatus ?? "Unavailable"}</dd></div>
            <div><dt>Government ID type</dt><dd>{selected.kycReview.idType ?? "Unavailable"}</dd></div>
            <div><dt>Identity checks</dt><dd>{checkLabel(selected.kycReview.identityChecksPassed)}</dd></div>
            <div><dt>Liveness</dt><dd>{checkLabel(selected.kycReview.livenessPassed)}</dd></div>
            <div><dt>Completed</dt><dd>{selected.kycReview.completedAt ? date(selected.kycReview.completedAt) : "—"}</dd></div>
            <div><dt>Reviewed</dt><dd>{selected.kycReview.reviewedAt ? date(selected.kycReview.reviewedAt) : "Not manually reviewed"}</dd></div>
            <div><dt>Reviewed by</dt><dd>{selected.kycReview.reviewedBy ? selected.kycReview.reviewedBy.slice(0,8) : "—"}</dd></div>
            <div><dt>Verification reference</dt><dd>{selected.kycReview.referenceId}</dd></div>
            {selected.kycReview.reviewReason && <div><dt>Review reason</dt><dd>{selected.kycReview.reviewReason}</dd></div>}
          </dl> : <p className="hint">No KYC session has been created.</p>}
          {revocationNotice && <p className="feedback success-feedback" role="status">{revocationNotice}</p>}
          {selected.kycReview?.status === "APPROVED" && <section className="admin-kyc-revocation" aria-labelledby="kyc-revocation-title">
            <div className="admin-kyc-revocation-heading">
              <span className="admin-kyc-revocation-icon" aria-hidden="true"><AlertTriangle size={18}/></span>
              <div>
                <h4 id="kyc-revocation-title">Revoke KYC approval</h4>
                <span className="admin-kyc-revocation-tag">Sensitive admin action</span>
              </div>
            </div>
            <p className="admin-kyc-revocation-description">Revoking approval blocks KYC-restricted financial actions for this user. Their existing verification record is retained, and they can submit a new verification afterward.</p>
            <div className="admin-kyc-revocation-field">
              <label htmlFor="kyc-revocation-reason">Reason for revocation <span>Required</span></label>
              <textarea id="kyc-revocation-reason" rows={4} maxLength={1000} value={revocationReason}
                onChange={event=>setRevocationReason(event.target.value)}
                placeholder="Provide a clear reason for this decision."/>
              <div className="admin-kyc-revocation-field-footer">
                {revocationError ? <p className="admin-kyc-revocation-error" role="alert">{revocationError}</p> : <span>Record the reason for the audit trail.</span>}
                <small>{revocationReason.length}/1000</small>
              </div>
            </div>
            <div className="admin-kyc-revocation-actions">
              <button type="button" className="admin-kyc-revoke-button" disabled={revocationBusy || !revocationReason.trim()}
                onClick={()=>void revokeKycApproval()}>{revocationBusy ? <><RefreshCw size={15} className="admin-user-modal-spinner"/> Revoking approval…</> : "Revoke KYC approval"}</button>
            </div>
          </section>}
          <p className="hint" style={{marginTop:12}}>Identity numbers, selfie images and provider document URLs are intentionally not exposed in this workspace.</p>
        </>}
        {detailTab === "TRANSACTIONS" && <>
          <div className="sectiontitle" style={{marginTop:18}}>
            <div><h4>Financial activity</h4><p className="hint">{walletActivity?.totalElements ?? 0} ledger entries · salary receipts, wallet movements and beneficiary payout activity.</p></div>
            <div className="actions">
              <input aria-label="Search financial activity" placeholder="Search description or category" value={walletActivityQuery} onChange={event=>{setWalletActivityQuery(event.target.value);setWalletActivityPage(0);}}/>
              <select aria-label="Filter financial activity" value={walletActivityType} onChange={event=>{setWalletActivityType(event.target.value);setWalletActivityPage(0);}}>
                <option value="">All activity</option><option value="CREDIT">Money in</option><option value="DEBIT">Money out</option>
              </select>
            </div>
          </div>
          {walletActivityError && <p className="error" role="alert">{walletActivityError}</p>}
          {!walletActivity ? <p className="hint">Loading financial activity…</p> : walletActivity.content.length ? <>
            <div className="tablewrap"><table><thead><tr><th>Reference</th><th>Destination / Account</th><th>Category</th><th>Date</th><th>Entry</th><th>Amount</th></tr></thead><tbody>{walletActivity.content.map(item=><tr key={item.id}>
              <td>{item.referenceId.slice(0,12)}</td><td>{item.walletName}</td><td>{item.referenceType.replace(/_/g," ")}</td>
              <td>{date(item.createdAt)}</td><td>{item.entryType==="CREDIT"?"Money in":"Money out"}</td>
              <td>{item.entryType==="DEBIT"?"−":"+"}{money(item.amountMinor)}</td>
            </tr>)}</tbody></table></div>
            {walletActivity.totalPages>1 && <div className="actions" style={{justifyContent:"space-between",marginTop:14}}>
              <span className="hint">Page {walletActivity.page+1} of {walletActivity.totalPages}</span>
              <div className="actions">
                <button className="secondary" disabled={walletActivityPage===0} onClick={()=>setWalletActivityPage(p=>p-1)}>Previous</button>
                <button className="secondary" disabled={walletActivityPage+1>=walletActivity.totalPages} onClick={()=>setWalletActivityPage(p=>p+1)}>Next</button>
              </div>
            </div>}
          </> : <p className="hint">No financial activity matches these filters.</p>}
        </>}
        {detailTab === "SPLIT_RULES" && <>
          <div className="sectiontitle" style={{marginTop:18}}>
            <div><h4>All split rules</h4><p className="hint">{selected.rules.length} configured rules</p></div>
            <div className="actions">
              <input aria-label="Search split rules" placeholder="Search rule or destination" value={ruleQuery} onChange={event=>setRuleQuery(event.target.value)}/>
              <select aria-label="Filter split rule status" value={ruleStatus} onChange={event=>setRuleStatus(event.target.value)}>
                <option value="ALL">All</option><option value="ACTIVE">Active</option><option value="PAUSED">Paused</option>
              </select>
            </div>
          </div>
          {visibleRules.length ? <div className="tablewrap"><table><thead><tr><th>Rule</th><th>Destination</th><th>Method</th><th>Priority</th><th>Date created</th><th>Allocated this month</th><th>Status</th></tr></thead><tbody>{visibleRules.map(rule=>{
            const destinationName = rule.destinationType==="WALLET"
              ? selected.wallets.find(wallet=>wallet.id===rule.destinationReference)?.name
              : selected.beneficiaries.find(item=>item.id===rule.destinationReference)?.accountName;
            return <tr key={rule.id}><td>{rule.name}</td><td>{destinationName ?? rule.destinationType}</td>
              <td>{rule.type === "FIXED" ? money(rule.value) : (rule.value/100).toFixed(2) + "%"}</td>
              <td>{rule.priority}</td><td>{date(rule.createdAt)}</td><td>{money(rule.allocatedThisMonthMinor)}</td>
              <td>{rule.enabled ? "Active" : "Paused"}</td></tr>;
          })}</tbody></table></div>:<p className="hint">{selected.rules.length ? "No split rules match these filters." : "No split rules configured."}</p>}
          <h4 style={{marginTop:22}}>Recent split executions</h4>
          {selected.splitRuns.length ? selected.splitRuns.map(run=><div className="card" key={run.depositId} style={{marginTop:10}}>
            <div className="sectiontitle"><b>{date(run.createdAt)} · {run.status}</b><span>{money(run.salaryAmountMinor)} salary</span></div>
            <p className="hint">Allocated {money(run.allocatedMinor)} · Remaining {money(run.remainingMinor)}</p>
            {run.allocations.length ? <div className="tablewrap"><table><thead><tr><th>Destination</th><th>Amount</th><th>Status</th></tr></thead><tbody>{run.allocations.map((entry,index)=><tr key={entry.ruleId ?? index}><td>{entry.destinationName}</td><td>{money(entry.amountMinor)}</td><td>{entry.status}</td></tr>)}</tbody></table></div>:<p className="hint">No allocation entries.</p>}
            {run.skippedRules.map((item,index)=><p className="hint" key={item.ruleId || index}>Skipped {item.name}: {item.reason} (requested {money(item.requestedAmountMinor)}).</p>)}
          </div>):<p className="hint">No split execution history found.</p>}
        </>}
        {detailTab === "WALLETS" && <>
          <h4 style={{marginTop:18}}>Savings wallets and goals</h4>
          {selected.wallets.filter(wallet=>wallet.type==="SAVINGS").length ? <div className="admin-wallet-grid">
            {selected.wallets.filter(wallet=>wallet.type==="SAVINGS").map(wallet=>{
              const progress = wallet.targetMinor && wallet.targetMinor > 0 ? Math.min(100,Math.round(wallet.balanceMinor / wallet.targetMinor * 100)) : 0;
              return <div className="card" key={wallet.id}>
                <div className="sectiontitle"><b>{wallet.name}</b><span className="badge pending">{wallet.category ?? "SAVINGS"}</span></div>
                <h3>{money(wallet.balanceMinor)}</h3>
                <p className="hint">{wallet.description ?? "Savings destination"}</p>
                {wallet.targetMinor ? <>
                  <div className="sectiontitle"><small className="hint">Target {money(wallet.targetMinor)}</small><b>{progress}%</b></div>
                  <div className="admin-progress-track"><div className="admin-progress-fill" style={{width:progress+"%"}}/></div>
                </> : <p className="hint">No target set</p>}
              </div>;
            })}
          </div> : <p className="hint">No savings wallets found.</p>}
          <h4 style={{marginTop:22}}>Available and pending balances</h4>
          {selected.wallets.filter(wallet=>wallet.type!=="SAVINGS").length ? <div className="tablewrap"><table><thead><tr><th>Account</th><th>Type</th><th>Balance</th></tr></thead><tbody>{selected.wallets.filter(wallet=>wallet.type!=="SAVINGS").map(wallet=><tr key={wallet.id}><td>{wallet.name}</td><td>{wallet.type}</td><td>{money(wallet.balanceMinor)}</td></tr>)}</tbody></table></div> : <p className="hint">No operational wallet accounts found.</p>}
          <div className="sectiontitle" style={{marginTop:22}}>
            <div><h4>All wallet activity</h4><p className="hint">{walletActivity?.totalElements ?? 0} ledger entries</p></div>
            <div className="actions">
              <input aria-label="Search wallet activity" placeholder="Search activity or reference" value={walletActivityQuery} onChange={event=>{setWalletActivityQuery(event.target.value);setWalletActivityPage(0);}}/>
              <select aria-label="Filter wallet activity" value={walletActivityType} onChange={event=>{setWalletActivityType(event.target.value);setWalletActivityPage(0);}}>
                <option value="">All</option><option value="CREDIT">Money in</option><option value="DEBIT">Money out</option>
              </select>
            </div>
          </div>
          {walletActivityError && <p className="error" role="alert">{walletActivityError}</p>}
          {!walletActivity ? <p className="hint">Loading wallet activity…</p> : walletActivity.content.length ? <>
            <div className="tablewrap"><table><thead><tr><th>Date</th><th>Wallet</th><th>Activity</th><th>Amount</th><th>Reference</th></tr></thead><tbody>{walletActivity.content.map(entry=><tr key={entry.id}>
              <td>{date(entry.createdAt)}</td><td>{entry.walletName}</td><td>{entry.description || entry.entryType}</td>
              <td>{entry.entryType==="DEBIT"?"−": "+"}{money(entry.amountMinor)}</td><td>{entry.referenceType}</td>
            </tr>)}</tbody></table></div>
            {walletActivity.totalPages>1 && <div className="actions" style={{justifyContent:"space-between",marginTop:14}}>
              <span className="hint">Page {walletActivity.page+1} of {walletActivity.totalPages}</span>
              <div className="actions">
                <button className="secondary" disabled={walletActivityPage===0} onClick={()=>setWalletActivityPage(p=>p-1)}>Previous</button>
                <button className="secondary" disabled={walletActivityPage+1>=walletActivity.totalPages} onClick={()=>setWalletActivityPage(p=>p+1)}>Next</button>
              </div>
            </div>}
          </> : <p className="hint">No wallet ledger activity matches these filters.</p>}
        </>}
        {detailTab === "BENEFICIARIES" && <>
          <div className="sectiontitle" style={{marginTop:18}}>
            <div><h4>All beneficiaries</h4><p className="hint">{selected.beneficiaries.length} saved beneficiaries · account numbers are masked.</p></div>
            <div className="actions">
              <input aria-label="Search beneficiaries" placeholder="Search recipient, bank or category" value={beneficiaryQuery} onChange={event=>setBeneficiaryQuery(event.target.value)}/>
              <select aria-label="Filter beneficiary split status" value={beneficiaryStatus} onChange={event=>setBeneficiaryStatus(event.target.value)}>
                <option value="ALL">All</option><option value="ACTIVE">Active</option><option value="PAUSED">Paused</option>
              </select>
            </div>
          </div>
          {visibleBeneficiaries.length ? <div className="tablewrap"><table><thead><tr><th>Account name</th><th>Bank</th><th>Account number</th><th>Category</th><th>Next split</th><th>Rule status</th></tr></thead><tbody>{visibleBeneficiaries.map(item=>{
            const linkedRule = selected.rules.find(rule => rule.destinationType==="BENEFICIARY" && rule.destinationReference===item.id);
            return <tr key={item.id}><td>{item.accountName}</td><td>{item.bankName}</td><td>{item.maskedAccountNumber}</td><td>{item.category}</td><td>{item.nextSplitDate ?? "Not scheduled"}</td><td>{linkedRule ? (linkedRule.enabled ? "Active" : "Paused") : "No rule"}</td></tr>;
          })}</tbody></table></div>:<p className="hint">{selected.beneficiaries.length ? "No beneficiaries match these filters." : "No beneficiaries saved."}</p>}
        </>}
      </section>
      </div>}
      <p className="hint" style={{marginTop:16}}>Operational safety: salary pay-ins are sandbox-only, require approved KYC and an active salary account, and are audited. Manual KYC decisions and payment reconciliation remain in their dedicated workflows.</p>
    </>}
    </>
  );
}
