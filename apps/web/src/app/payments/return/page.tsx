"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { verifyFlutterwavePayment } from "../../../lib/api";
import { getAccessToken } from "../../../lib/auth";

type Result = "checking" | "success" | "failed" | "cancelled" | "error";

export default function PaymentReturnPage() {
  const router = useRouter();
  const [result, setResult] = useState<Result>("checking");
  const [message, setMessage] = useState("Confirming your payment securely with Flutterwave…");

  useEffect(() => {
    let active = true;
    async function confirm() {
      const params = new URLSearchParams(window.location.search);
      const status = params.get("status");
      const txRef = params.get("tx_ref");
      const transactionId = params.get("transaction_id");

      if (!getAccessToken()) {
        router.replace("/login");
        return;
      }
      if (status === "cancelled") {
        setResult("cancelled");
        setMessage("You cancelled the checkout. No deposit was recorded.");
        return;
      }
      if (status !== "successful" || !txRef || !transactionId) {
        setResult("failed");
        setMessage("Flutterwave did not report a completed payment. No deposit was recorded.");
        return;
      }
      try {
        const verification = await verifyFlutterwavePayment(txRef, transactionId);
        if (!active) return;
        if (verification.status === "SUCCESSFUL") {
          setResult("success");
          setMessage("Payment verified. Your PaySplit allocation record has been created.");
        } else {
          setResult("error");
          setMessage("We could not confirm this payment yet. Refresh your dashboard later; do not pay again until you check your transaction status.");
        }
      } catch (error) {
        if (!active) return;
        setResult("error");
        setMessage(error instanceof Error ? error.message : "Payment verification could not be completed.");
      }
    }
    void confirm();
    return () => { active = false; };
  }, [router]);

  return (
    <main className="loading-screen" style={{ minHeight: "100vh", padding: "32px", textAlign: "center" }}>
      <span className="brand-icon">P</span>
      <h1 style={{ marginTop: 24 }}>Payment {result === "checking" ? "confirmation" : result}</h1>
      <p style={{ maxWidth: 520, lineHeight: 1.7 }}>{message}</p>
      {result !== "checking" && <Link className="primary" href="/">Return to PaySplit</Link>}
    </main>
  );
}
