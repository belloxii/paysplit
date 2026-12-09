"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ApiError, Deposit, getDeposit } from "../../../lib/api";
import { clearAccessToken, getAccessToken } from "../../../lib/auth";
import { WorkspaceShell } from "../../../components/ui/workspace-shell";
import { PageHeading } from "../../../components/ui/page-heading";
const money=(minor:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:2}).format(minor/100);
export default function DepositReceiptPage(){
 const params=useParams();const id=typeof params.id==="string"?params.id:"";const router=useRouter();
 const [deposit,setDeposit]=useState<Deposit|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{if(!getAccessToken()){router.replace("/login");return}if(!id)return;let active=true;getDeposit(id).then(d=>{if(active)setDeposit(d)}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){clearAccessToken();router.replace("/login")}else setError(e instanceof Error?e.message:"Unable to load receipt.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[id,router]);
 return <WorkspaceShell><PageHeading eyebrow="PAYMENT RECORD" title="Deposit receipt" description="A user-scoped record of the deposit and its allocation outcome." action={<button className="secondary" onClick={()=>window.print()}>Print receipt</button>}/>
 <section className="card receipt" style={{maxWidth:720,margin:"20px auto"}}>{loading?<p className="hint">Loading receipt…</p>:error?<p className="error">{error}</p>:deposit?<><div className="receiptbrand"><b>PaySplit</b><span className={deposit.source==="SIMULATED"?"badge pending":"badge success"}>{deposit.status}</span></div><h2>{money(deposit.amountMinor)}</h2><p className="hint">{new Intl.DateTimeFormat("en-NG",{dateStyle:"full",timeStyle:"short"}).format(new Date(deposit.receivedAt))}</p><div className="receiptmeta"><span>Receipt reference</span><b>{deposit.id}</b><span>Payment source</span><b>{deposit.source}</b><span>Currency</span><b>{deposit.currency}</b><span>Total allocated</span><b>{money(deposit.totalAllocatedMinor)}</b><span>Remaining</span><b>{money(deposit.remainingMinor)}</b></div><h3>Allocation details</h3>{deposit.allocations.length?deposit.allocations.map((a,i)=><div className="allocation" key={a.ruleId??i}><div className="allocationbody"><b>{a.destinationName}</b><small>{a.status}</small></div><strong>{money(a.amountMinor)}</strong></div>):<p className="hint">No allocation entries were created for this deposit.</p>}<p className="hint">This receipt reflects the status returned by PaySplit. Simulated deposits are not payments and do not represent money received.</p></>:null}</section>
 <p><Link className="text-action" href="/transactions">← Back to transactions</Link></p>
 </WorkspaceShell>;
}
