"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, Deposit, createFlutterwaveCheckout, getDeposits, simulateDeposit } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
const money=(minor:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:2}).format(minor/100);
const date=(value:string)=>new Intl.DateTimeFormat("en-NG",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));
export default function DepositsPage(){
 const router=useRouter();const [deposits,setDeposits]=useState<Deposit[]>([]),[amount,setAmount]=useState("50000"),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 useEffect(()=>{if(!getAccessToken()){router.replace("/login");return}let active=true;getDeposits().then(d=>{if(active)setDeposits(d)}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){clearAccessToken();router.replace("/login")}else setError(e instanceof Error?e.message:"Unable to load deposits.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[router]);
 const amountMinor=Math.round(Number(amount)*100);
 function validate(){if(!Number.isFinite(amountMinor)||amountMinor<100)return "Enter a valid amount of at least ₦1.00.";return ""}
 async function checkout(){setError("");setNotice("");const invalid=validate();if(invalid){setError(invalid);return}setBusy(true);try{const intent=await createFlutterwaveCheckout(amountMinor,crypto.randomUUID());if(!intent.checkoutUrl)throw new Error("Flutterwave did not return a checkout link.");window.location.assign(intent.checkoutUrl)}catch(e){setError(e instanceof Error?e.message:"Unable to start Flutterwave checkout.")}finally{setBusy(false)}}
 async function simulation(event:FormEvent<HTMLFormElement>){event.preventDefault();setError("");setNotice("");const invalid=validate();if(invalid){setError(invalid);return}setBusy(true);try{const item=await simulateDeposit(amountMinor,crypto.randomUUID());setDeposits(current=>[item,...current]);setNotice("Simulation recorded. No money was moved.")}catch(e){setError(e instanceof Error?e.message:"Unable to record simulation.")}finally{setBusy(false)}}
 return <WorkspaceShell><PageHeading eyebrow="ADD MONEY" title="Deposits" description="Fund your PaySplit account using hosted checkout or record a clearly labelled test simulation."/>
 {(error||notice)&&<p className={error?"error":"feedback success-feedback"} role="status">{error||notice}</p>}
 <div className="twocol" style={{marginTop:20}}>
 <section className="card"><div className="sectiontitle"><h3>Flutterwave hosted checkout</h3><span className="badge pending">TEST MODE</span></div><label htmlFor="deposit-amount">Amount (NGN)</label><input id="deposit-amount" type="number" min="1" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/><div className="amountpreview">Checkout amount<strong>{money(Number.isFinite(amountMinor)?amountMinor:0)}</strong></div><button className="primary full" disabled={busy} onClick={()=>void checkout()}>{busy?"Preparing checkout…":"Continue to secure checkout"}</button><p className="hint">Your payment is handled on Flutterwave&apos;s hosted page. The server verifies the transaction before recording a deposit. Provider keys stay on the backend.</p></section>
 <section className="card"><div className="sectiontitle"><h3>Developer simulation</h3><span className="badge pending">NO PAYMENT</span></div><p className="hint">Use this only to test allocation calculations without contacting a payment provider.</p><form onSubmit={simulation}><button className="secondary full" disabled={busy}>{busy?"Recording…":"Record simulated deposit"}</button></form><div className="infocard card" style={{marginTop:18}}><b>Important</b><p>This simulation is not a Flutterwave payment and does not move real money.</p></div></section>
 </div>
 <section className="card" style={{marginTop:16}}><div className="sectiontitle"><h3>Recent deposits</h3><span>{deposits.length} RECORDS</span></div>{loading?<p className="hint">Loading deposits…</p>:deposits.length?<div className="tablewrap"><table><thead><tr><th>Reference</th><th>Received</th><th>Source</th><th>Amount</th><th>Allocated</th><th>Status</th></tr></thead><tbody>{deposits.map(d=><tr key={d.id}><td><b>{d.id.slice(0,8)}</b></td><td>{date(d.receivedAt)}</td><td>{d.source}</td><td>{money(d.amountMinor)}</td><td>{money(d.totalAllocatedMinor)}</td><td><span className={d.source==="FLUTTERWAVE"?"badge":"badge pending"}>{d.status}</span></td></tr>)}</tbody></table></div>:<div className="empty">No deposits have been recorded yet.</div>}</section>
 </WorkspaceShell>
}
