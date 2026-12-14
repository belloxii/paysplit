"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { ApiError, AdminKycReviewItem, AdminKycReviewPage, getAdminKycReviews, decideAdminKycReview, clearAdminKycAmlAfterReview } from "../../../lib/api";
import { PageHeading } from "../../../components/ui/page-heading";

const checkLabel = (value: boolean | null) => value === true ? "Passed" : value === false ? "Needs review" : "Unavailable";
const date = (value: string) => new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium", timeStyle: "short",
}).format(new Date(value));

export default function AdminKycQueuePage() {
  const [data, setData] = useState<AdminKycReviewPage | null>(null);
  const [selected, setSelected] = useState<AdminKycReviewItem | null>(null);
  const [reason, setReason] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [decisionError, setDecisionError] = useState("");
  const [notice, setNotice] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(async (nextPage = page) => {
    setLoading(true);
    setLoadError(""); setDecisionError("");
    setForbidden(false);
    try {
      setData(await getAdminKycReviews(nextPage, 20));
    } catch (cause) {
      if (cause instanceof ApiError && (cause.status === 403 || cause.status === 401)) setForbidden(true);
      else setLoadError(cause instanceof Error ? cause.message : "Unable to load the KYC review queue.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { void load(page); }, [load, page]);

  async function clearAml() {
    if (!selected) return;
    if (!reason.trim()) {
      setDecisionError("Enter the compliance review reason and case reference before clearing AML.");
      return;
    }
    setBusy(true);
    setLoadError(""); setDecisionError(""); setNotice("");
    try {
      const result = await clearAdminKycAmlAfterReview(selected.sessionId, reason.trim());
      setSelected(current => current ? {
        ...current,
        amlClearedAfterReview: true,
        amlReviewedBy: result.reviewedBy,
        amlReviewedAt: result.reviewedAt,
        amlReviewReason: result.reason,
      } : current);
      setNotice("AML marked cleared after compliance review. Dojah's original AML result remains unchanged. You can now make the final KYC decision.");
      setReason("");
      await load(page);
    } catch (cause) {
      setDecisionError(cause instanceof Error ? cause.message : "Unable to record AML clearance.");
    } finally {
      setBusy(false);
    }
  }

  async function decide(decision: "APPROVE" | "REJECT") {
    if (!selected) return;
    if (!reason.trim()) {
      setDecisionError("Enter a decision reason before approving or rejecting this verification.");
      return;
    }
    setBusy(true);
    setLoadError(""); setDecisionError("");
    setNotice("");
    try {
      const result = await decideAdminKycReview(selected.sessionId, decision, reason.trim());
      setNotice(`KYC review recorded: ${result.status.replaceAll("_", " ")}. The user has been notified.`);
      setSelected(null);
      setReason("");
      await load(page);
    } catch (cause) {
      setDecisionError(cause instanceof Error ? cause.message : "Unable to record the KYC decision.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    
      <PageHeading eyebrow="RESTRICTED OPERATIONS" title="KYC review queue"
        description="Review completed Dojah checks that require a human compliance decision."
        action={<Link className="secondary" href="/admin"><ArrowLeft size={15}/> Admin console</Link>} />
      {forbidden ? <section className="card" role="alert">
        <div className="sectiontitle"><h3><ShieldCheck size={18}/> Administrator access required</h3></div>
        <p className="hint">Only an account with the ADMIN role can access manual KYC reviews. Access is enforced by the backend.</p>
      </section> : <>
        {loadError && <p className="error" role="alert">{loadError}</p>}
        {notice && <p className="feedback success-feedback" role="status">{notice}</p>}\n        {data?.amlEnforcementEnabled === false && <p className="error" role="alert" style={{marginTop:14}}>DEMO MODE: AML enforcement is OFF. Manual approvals still require successful provider, identity, government ID match and liveness checks. Do not use for real customers.</p>}
        <section className="card" style={{marginTop:18}}>
          <div className="sectiontitle">
            <div><h3>Awaiting decision</h3><p className="hint">Only the verification reference and basic account details are shown. Raw identity documents, BVN/NIN values and selfie data are not stored or exposed here.</p></div>
            <div className="actions"><span className="badge pending">{data?.totalElements ?? 0} pending</span><button className="secondary" disabled={loading} onClick={() => void load(page)}><RefreshCw size={15}/> Refresh</button></div>
          </div>
          {loading ? <p className="hint">Loading review queue…</p> : data?.content.length ? <div className="tablewrap">
            <table><thead><tr><th>User</th><th>Reference</th><th>ID type</th><th>AML</th><th>Identity checks</th><th>ID number match</th><th>Liveness</th><th>Submitted</th><th>Action</th></tr></thead>
              <tbody>{data.content.map(item => <tr key={item.sessionId}>
                <td><b>{item.fullName}</b><small className="subline">{item.email}</small></td>
                <td>{item.referenceId}</td><td>{item.idType ?? "—"}</td><td>{checkLabel(item.amlStatus)}</td><td>{checkLabel(item.identityChecksPassed)}</td><td>{checkLabel(item.identityMatchesDojah)}</td><td>{checkLabel(item.livenessPassed)}</td><td>{date(item.completedAt ?? item.createdAt)}</td>
                <td><button className="secondary" onClick={() => {setSelected(item);setReason("");setLoadError(""); setDecisionError("");}}>Review</button></td>
              </tr>)}</tbody>
            </table>
          </div> : <div className="empty">No KYC sessions are awaiting manual review.</div>}
          {data && data.totalPages > 1 && <div className="actions" style={{justifyContent:"space-between",marginTop:16}}>
            <span className="hint">Page {data.page+1} of {data.totalPages}</span>
            <div className="actions"><button className="secondary" disabled={page===0||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="secondary" disabled={page+1>=data.totalPages||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div>
          </div>}
        </section>
        {selected && <section className="card" style={{marginTop:18}}>
          <div className="sectiontitle"><div><h3>Manual compliance decision</h3><p className="hint">A decision is final for this verification session and cannot be submitted twice.</p></div><button className="secondary" onClick={()=>setSelected(null)} disabled={busy}>Close</button></div>
          <div className="stats admin-kyc-review-stats" style={{marginTop:14}}>
            <div><small className="hint">Account holder</small><b>{selected.fullName}</b></div>
            <div><small className="hint">Email</small><b>{selected.email}</b></div>
            <div><small className="hint">Dojah reference</small><b>{selected.referenceId}</b></div>
          </div>
          <div className="card admin-kyc-review-summary" style={{marginTop:16}}>
            <h4>Safe provider check summary</h4>
            <p><b>Provider status:</b> {selected.providerStatus ?? "Unavailable"}</p>
            <p><b>Government ID type:</b> {selected.idType ?? "Unavailable"}</p>
            <p><b>Overall provider check:</b> {checkLabel(selected.providerOverallStatus)}</p>
            <p><b>Original Dojah AML result:</b> {checkLabel(selected.amlStatus)}</p>
            <p><b>AML compliance decision:</b> {selected.amlClearedAfterReview ? "Cleared after review" : selected.amlStatus === true ? "Passed by Dojah" : data?.amlEnforcementEnabled === false ? "Bypassed in demo mode" : "Not cleared"}</p>
            {selected.amlClearedAfterReview && <p><b>AML review reason:</b> {selected.amlReviewReason ?? "Recorded"}</p>}
            <p><b>Identity checks:</b> {checkLabel(selected.identityChecksPassed)}</p>
            <p><b>Captured NIN/BVN match:</b> {checkLabel(selected.identityMatchesDojah)}</p>
            <p><b>Liveness check:</b> {checkLabel(selected.livenessPassed)}</p>
            <p className="hint">Only check outcomes are retained. Raw identity numbers, selfie images and provider document URLs are not stored in this review record.</p>
          </div>
          <label htmlFor="review-reason" style={{display:"block",marginTop:18}}>Review reason (required)</label>
          <textarea id="review-reason" rows={4} required maxLength={1000} aria-invalid={Boolean(decisionError)} aria-describedby={decisionError ? "review-reason-error" : undefined} value={reason} onChange={event=>{setReason(event.target.value);setDecisionError("");}} placeholder="Record the compliance finding and case/reference number. Do not include BVN, NIN or other sensitive identity data." style={{width:"100%",marginTop:8}}/>
          {decisionError && <p id="review-reason-error" className="error" role="alert">{decisionError}</p>}
          <div className="actions" style={{marginTop:14}}>
            {selected.amlStatus === false && !selected.amlClearedAfterReview
              && selected.providerOverallStatus === true
              && selected.identityChecksPassed === true
              && selected.identityMatchesDojah === true
              && selected.livenessPassed === true
              && <button className="secondary" disabled={busy||!reason.trim()} onClick={()=>void clearAml()}><ShieldCheck size={16}/>{busy?"Saving…":"Clear AML after review"}</button>}
            <button className="primary" disabled={busy||!reason.trim()||(data?.amlEnforcementEnabled !== false && !selected.amlClearedAfterReview && selected.amlStatus !== true)||selected.providerOverallStatus !== true||selected.identityChecksPassed !== true||selected.identityMatchesDojah !== true||selected.livenessPassed !== true} onClick={()=>void decide("APPROVE")}><CheckCircle2 size={16}/>{busy?"Saving…":"Approve verification"}</button>
            <button className="secondary" disabled={busy||!reason.trim()} onClick={()=>void decide("REJECT")}><XCircle size={16}/>Reject verification</button>
          </div>
        </section>}
      </>}
    
    </>
  );
}
