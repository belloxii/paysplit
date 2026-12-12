"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Archive, Save, ShieldCheck } from "lucide-react";
import { ApiError, BeneficiaryDetail, ApiPage, Transfer, archiveBeneficiary, getBeneficiary, getBeneficiaryTransfers, updateBeneficiary } from "../../../lib/api";
import { clearAccessToken, getAccessToken } from "../../../lib/auth";
import { WorkspaceShell } from "../../../components/ui/workspace-shell";
import { PageHeading } from "../../../components/ui/page-heading";

const categories = ["FAMILY", "PERSONAL", "RENT", "UTILITIES", "EDUCATION", "BILLS", "OTHER"];
const money = (minor: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(minor / 100);
const date = (value: string) => new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export default function BeneficiaryDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [detail, setDetail] = useState<BeneficiaryDetail | null>(null);
  const [history, setHistory] = useState<ApiPage<Transfer> | null>(null);
  const [page, setPage] = useState(0);
  const [category, setCategory] = useState("OTHER");
  const [narration, setNarration] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    setLoading(true);
    Promise.all([getBeneficiary(params.id), getBeneficiaryTransfers(params.id, page, 10)])
      .then(([value, transfers]) => {
        if (!active) return;
        setDetail(value);
        setHistory(transfers);
        setCategory(value.beneficiary.category);
        setNarration(value.beneficiary.narration ?? "");
      })
      .catch(cause => {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) {
          clearAccessToken(); router.replace("/login");
        } else setError(cause instanceof Error ? cause.message : "Unable to load beneficiary details.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id, page, router]);

  async function save() {
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await updateBeneficiary(params.id, category, narration);
      setDetail(current => current ? { ...current, beneficiary: updated } : current);
      setEditing(false);
      setNotice("Beneficiary details updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update beneficiary.");
    } finally { setBusy(false); }
  }

  async function archive() {
    setBusy(true); setError("");
    try {
      await archiveBeneficiary(params.id);
      router.push("/recipients");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to remove beneficiary.");
      setConfirmArchive(false);
    } finally { setBusy(false); }
  }

  const beneficiary = detail?.beneficiary;
  const rule = detail?.linkedRule;

  return (
    <WorkspaceShell>
      <PageHeading eyebrow="BENEFICIARY DETAILS" title={loading ? "Beneficiary" : beneficiary?.accountName ?? "Beneficiary not found"}
        description="Review saved bank details, linked split rules and payout history."
        action={<Link className="secondary linkbutton" href="/recipients"><ArrowLeft size={15}/> All beneficiaries</Link>} />
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="feedback success-feedback" role="status">{notice}</p>}
      {loading ? <section className="card empty">Loading beneficiary details…</section> : !detail ? <section className="card empty">Beneficiary not found.</section> : <>
        <div className="twocol" style={{ marginTop: 18 }}>
          <section className="card">
            <div className="sectiontitle"><h3>Bank account</h3><span className={beneficiary?.archived ? "badge pending" : "badge success"}>{beneficiary?.archived ? "ARCHIVED" : "SAVED"}</span></div>
            <div className="wallet-detail-meta"><span>Account name</span><b>{beneficiary?.accountName}</b></div>
            <div className="wallet-detail-meta"><span>Bank</span><b>{beneficiary?.bankName}</b></div>
            <div className="wallet-detail-meta"><span>Account number</span><b>{beneficiary?.maskedAccountNumber}</b></div>
            <div className="wallet-detail-meta"><span>Date added</span><b>{beneficiary?.createdAt ? date(beneficiary.createdAt) : "—"}</b></div>
            <p className="hint">Account numbers are masked. To change bank or account details, add a newly resolved beneficiary; saved provider details are not edited in place.</p>
          </section>
          <section className="card">
            <div className="sectiontitle"><h3>Category and narration</h3><button className="secondary" disabled={beneficiary?.archived} onClick={() => setEditing(value => !value)}>{editing ? "Cancel" : "Edit"}</button></div>
            {editing ? <>
              <label htmlFor="beneficiary-detail-category">Category</label>
              <select id="beneficiary-detail-category" value={category} onChange={event => setCategory(event.target.value)}>
                {categories.map(item => <option key={item} value={item}>{item.charAt(0) + item.slice(1).toLowerCase()}</option>)}
              </select>
              <label htmlFor="beneficiary-detail-narration">Payment narration / reference</label>
              <input id="beneficiary-detail-narration" maxLength={180} value={narration} onChange={event => setNarration(event.target.value)} />
              <button className="primary" disabled={busy} onClick={() => void save()}><Save size={15}/> Save changes</button>
            </> : <>
              <div className="wallet-detail-meta"><span>Category</span><b>{beneficiary?.category}</b></div>
              <div className="wallet-detail-meta"><span>Narration</span><b>{beneficiary?.narration || "Not set"}</b></div>
            </>}
          </section>
        </div>
        <section className="card" style={{ marginTop: 16 }}>
          <div className="sectiontitle"><h3>Linked split rule</h3></div>
          {rule ? <div className="allocation"><i/><div className="allocationbody"><b>{rule.name}</b><small>{rule.type === "FIXED" ? "Fixed amount" : "Percentage"} · Priority {rule.priority} · {rule.enabled ? "Active" : "Paused"}</small></div><strong>{rule.type === "FIXED" ? money(rule.value) : `${(rule.value / 100).toFixed(2)}%`}</strong><Link className="secondary" href={`/allocations?beneficiaryId=${beneficiary?.id}`}>Reconfigure</Link></div>
            : <div className="empty">No split rule is linked to this beneficiary. <Link href={`/allocations?beneficiaryId=${beneficiary?.id}`}>Create a split rule</Link>.</div>}
        </section>
        <section className="card" style={{ marginTop: 16 }}>
          <div className="sectiontitle"><div><h3>Transfer history</h3><p className="hint">Past and pending payouts to this bank account.</p></div><span>{history?.totalElements ?? 0} transfers</span></div>
          {history?.content.length ? <div className="tablewrap"><table><thead><tr><th>Date</th><th>Reference</th><th>Amount</th><th>Status</th><th>Narration</th></tr></thead><tbody>{history.content.map(item => <tr key={item.id}><td>{date(item.createdAt)}</td><td>{item.reference}</td><td>{money(item.amountMinor)}</td><td><span className={item.status === "SUCCESSFUL" ? "badge success" : "badge pending"}>{item.status.replaceAll("_", " ")}</span></td><td>{item.narration}</td></tr>)}</tbody></table></div> : <div className="empty">No transfers have been made to this beneficiary.</div>}
          {history && history.totalPages > 1 && <div className="actions" style={{ justifyContent: "space-between", marginTop: 14 }}><button className="secondary" disabled={page === 0} onClick={() => setPage(value => value - 1)}>Previous</button><span className="hint">Page {page + 1} of {history.totalPages}</span><button className="secondary" disabled={page + 1 >= history.totalPages} onClick={() => setPage(value => value + 1)}>Next</button></div>}
        </section>
        {!beneficiary?.archived && <section className="card" style={{ marginTop: 16 }}>
          <div className="sectiontitle"><h3>Remove beneficiary</h3><button className="secondary" onClick={() => setConfirmArchive(value => !value)}><Archive size={15}/> Remove</button></div>
          <p className="hint">Removal hides this beneficiary from new rules but preserves historical transfer records. A linked rule or pending payout must be resolved first.</p>
          {confirmArchive && <div className="feedback" role="alert"><p>Are you sure you want to remove this beneficiary?</p><div className="actions"><button className="secondary" disabled={busy} onClick={() => setConfirmArchive(false)}>Cancel</button><button className="primary" disabled={busy} onClick={() => void archive()}>{busy ? "Removing…" : "Confirm removal"}</button></div></div>}
        </section>}
        <div className="kyc-gate-note" style={{ marginTop: 16 }}><ShieldCheck size={16}/><p>Saving a beneficiary is configuration only. Actual payouts require approved KYC, available funds and server-side provider confirmation.</p></div>
      </>}
    </WorkspaceShell>
  );
}
