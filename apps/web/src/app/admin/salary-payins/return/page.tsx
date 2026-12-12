"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import { ApiError, FlutterwaveCheckout, verifyAdminSalaryPayIn } from "../../../../lib/api";
import { AdminShell } from "../../../../components/admin/admin-shell";
import { PageHeading } from "../../../../components/ui/page-heading";

const money = (minor: number) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency: "NGN", maximumFractionDigits: 2,
}).format(minor / 100);

export default function AdminSalaryPayInReturnPage() {
  const [payment, setPayment] = useState<FlutterwaveCheckout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const txRef = params.get("tx_ref") ?? params.get("txRef") ?? "";
    const returnedStatus = (params.get("status") ?? "").toLowerCase();
    if (returnedStatus === "cancelled" || returnedStatus === "cancel") {
      setCancelled(true);
      setLoading(false);
      return;
    }
    const transactionId = Number(params.get("transaction_id") ?? params.get("transactionId"));
    if (!txRef || !Number.isSafeInteger(transactionId) || transactionId <= 0) {
      setError("Flutterwave did not return a verifiable transaction reference. Check the salary test run history before retrying.");
      setLoading(false);
      return;
    }
    verifyAdminSalaryPayIn(txRef, transactionId)
      .then(setPayment)
      .catch(cause => setError(cause instanceof ApiError ? cause.message : "Unable to verify the Flutterwave test payment."))
      .finally(() => setLoading(false));
  }, []);

  const successful = payment?.status?.toUpperCase() === "SUCCESSFUL";
  const failed = payment?.status?.toUpperCase() === "FAILED";

  return (
    <AdminShell>
      <PageHeading eyebrow="SANDBOX PAYMENT RETURN" title="Salary test pay-in" description="PaySplit verifies the provider transaction server-to-server before reporting the outcome."/>
      <section className="card" style={{marginTop:20}}>
        {loading ? <p className="hint">Verifying the Flutterwave transaction…</p> : cancelled ? <div role="status">
          <XCircle size={28}/><h3>Checkout cancelled</h3><p className="hint">No successful payment was verified. Check the salary test run history before starting another attempt.</p>
        </div> : error ? <div role="alert">
          <XCircle size={28}/><h3>Verification could not be completed</h3><p className="hint">{error}</p>
        </div> : payment ? <div>
          {successful ? <CheckCircle2 size={30}/> : failed ? <XCircle size={30}/> : <Clock3 size={30}/>}
          <h3 style={{marginTop:10}}>{successful ? "Test salary payment confirmed" : failed ? "Test salary payment failed" : "Payment is awaiting confirmation"}</h3>
          <p className="hint">{money(payment.amountMinor)} · {payment.txRef} · {payment.status}</p>
          <p className="hint">{successful ? "The provider payment has been verified and PaySplit has processed it through the target user&apos;s split workflow. Open the run history to inspect allocations and skipped rules." : "The provider status is not yet successful. Refresh the run history before initiating another test payment."}</p>
        </div> : null}
        <div className="actions" style={{marginTop:18}}>
          <Link className="primary" href="/admin/salary-payins">View salary test runs</Link>
          <Link className="secondary" href="/admin">Admin overview</Link>
        </div>
      </section>
    </AdminShell>
  );
}
