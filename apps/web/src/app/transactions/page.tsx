"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError, Deposit, Transfer, downloadWalletStatement, getDeposits, getTransfers } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
const money=(minor:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:2}).format(minor/100);
const when=(value:string)=>new Intl.DateTimeFormat("en-NG",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));
export default function TransactionsPage(){
 const router=useRouter();const [deposits,setDeposits]=useState<Deposit[]>([]),[transfers,setTransfers]=useState<Transfer[]>([]);
 const [loading,setLoading]=useState(true),[downloading,setDownloading]=useState(false),[error,setError]=useState("");
 useEffect(()=>{if(!getAccessToken()){router.replace("/login");return}let active=true;Promise.all([getDeposits(),getTransfers()]).then(([d,t])=>{if(active){setDeposits(d);setTransfers(t)}}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){clearAccessToken();router.replace("/login")}else setError(e instanceof Error?e.message:"Unable to load activity.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[router]);
 async function download(){setDownloading(true);setError("");try{const to=new Date(),from=new Date();from.setDate(from.getDate()-30);await downloadWalletStatement(from.toISOString().slice(0,10),to.toISOString().slice(0,10))}catch(e){setError(e instanceof Error?e.message:"Unable to download statement.")}finally{setDownloading(false)}}
 return <WorkspaceShell><PageHeading eyebrow="ACCOUNT ACTIVITY" title="Transactions" description="Review deposit, wallet and payout activity." action={<button className="secondary" disabled={downloading} onClick={()=>void download()}>{downloading?"Preparing…":"Download 30-day statement"}</button>}/>
 {error&&<p className="error" role="alert">{error}</p>}
 <section className="card" style={{marginTop:20}}><div className="sectiontitle"><h3>Deposit activity</h3><span>{deposits.length} EVENTS</span></div>{loading?<p className="hint">Loading deposits…</p>:deposits.length?<div className="tablewrap"><table><thead><tr><th>Reference</th><th>Source</th><th>Date</th><th>Amount</th><th>Allocated</th><th>Remainder</th><th>Status</th></tr></thead><tbody>{deposits.map(row=><tr key={row.id}><td><Link className="text-action" href={`/deposits/${row.id}`}>{row.id.slice(0,8)}</Link></td><td>{row.source}</td><td>{when(row.receivedAt)}</td><td>{money(row.amountMinor)}</td><td>{money(row.totalAllocatedMinor)}</td><td>{money(row.remainingMinor)}</td><td><span className="badge pending">{row.status}</span></td></tr>)}</tbody></table></div>:<div className="empty">No deposit activity yet.</div>}</section>
 <section className="card" style={{marginTop:16}}><div className="sectiontitle"><h3>Payout transfers</h3><span>{transfers.length} TRANSFERS</span></div>{loading?<p className="hint">Loading transfers…</p>:transfers.length?<div className="tablewrap"><table><thead><tr><th>Reference</th><th>Date</th><th>Narration</th><th>Amount</th><th>Status</th></tr></thead><tbody>{transfers.map(t=><tr key={t.id}><td><b>{t.reference}</b></td><td>{when(t.createdAt)}</td><td>{t.narration}</td><td>{money(t.amountMinor)}</td><td><span className={t.status==="SUCCESSFUL"?"badge success":"badge pending"}>{t.status.replaceAll("_"," ")}</span></td></tr>)}</tbody></table></div>:<div className="empty">No payout transfers yet.</div>}</section>
 <p className="hint" style={{marginTop:16}}>The downloadable CSV contains wallet ledger entries for the selected 30-day period. It does not include raw bank account or identity information.</p>
 </WorkspaceShell>;
}
