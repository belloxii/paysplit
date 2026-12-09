"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { verifyFlutterwavePayment } from "../../../lib/api";
import { WorkspaceShell } from "../../../components/ui/workspace-shell";
import { PageHeading } from "../../../components/ui/page-heading";
export default function DepositReturnPage(){
 const [state,setState]=useState("VERIFYING"),[message,setMessage]=useState("Checking the payment with Flutterwave…");
 useEffect(()=>{let active=true;const params=new URLSearchParams(window.location.search);const status=params.get("status"),txRef=params.get("tx_ref"),rawId=params.get("transaction_id"),id=rawId?Number(rawId):0;
 if(status==="cancelled"){setState("CANCELLED");setMessage("The checkout was cancelled. No deposit has been recorded.");return()=>{active=false}}
 if(!txRef||!Number.isSafeInteger(id)||id<=0){setState("INVALID");setMessage("The return link is missing the transaction reference needed for server verification.");return()=>{active=false}}
 verifyFlutterwavePayment(txRef,id).then(intent=>{if(!active)return;setState(intent.status);setMessage(intent.status==="SUCCESSFUL"?"Flutterwave confirmed the payment. Your deposit has been recorded.":intent.status==="FAILED"?"Flutterwave reports that this payment failed.":"The payment is not confirmed yet. Check back shortly.")}).catch(error=>{if(!active)return;setState("ERROR");setMessage(error instanceof Error?error.message:"Unable to verify this payment. Please contact support with your reference.")});
 return()=>{active=false};
 },[]);
 return <WorkspaceShell><PageHeading eyebrow="PAYMENT CONFIRMATION" title="Checkout result" description="PaySplit verifies every returned payment directly with Flutterwave."/><section className="card" style={{maxWidth:680,margin:"20px auto"}}><div className="sectiontitle"><h3>Payment status</h3><span className="badge pending">{state}</span></div><p>{message}</p><p className="hint">A browser redirect alone is never treated as proof of payment. Your account is updated only after server-side transaction verification.</p><Link className="primary linkbutton" href="/deposits">Return to deposits</Link></section></WorkspaceShell>
}
