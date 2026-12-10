"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { ApiError, Deposit, Transfer, downloadWalletStatement, getDeposits, getTransfers } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
const money=(minor:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:2}).format(minor/100);
const when=(value:string)=>new Intl.DateTimeFormat("en-NG",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));
type ActivityFilter = "ALL" | "DEPOSITS" | "PAYOUTS";
export default function TransactionsPage(){
 const router=useRouter();const [deposits,setDeposits]=useState<Deposit[]>([]),[transfers,setTransfers]=useState<Transfer[]>([]);
 const [loading,setLoading]=useState(true),[downloading,setDownloading]=useState(false),[error,setError]=useState(""),[query,setQuery]=useState(""),[filter,setFilter]=useState<ActivityFilter>("ALL");
 useEffect(()=>{if(!getAccessToken()){router.replace("/login");return}let active=true;Promise.all([getDeposits(),getTransfers()]).then(([d,t])=>{if(active){setDeposits(d);setTransfers(t)}}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){clearAccessToken();router.replace("/login")}else setError(e instanceof Error?e.message:"Unable to load activity.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[router]);
 const filteredDeposits=useMemo(()=>deposits.filter(row=>`${row.id} ${row.source} ${row.status}`.toLowerCase().includes(query.toLowerCase())),[deposits,query]);
 const filteredTransfers=useMemo(()=>transfers.filter(row=>`${row.reference} ${row.narration} ${row.status}`.toLowerCase().includes(query.toLowerCase())),[transfers,query]);
 async function download(){setDownloading(true);setError("");try{const to=new Date(),from=new Date();from.setDate(from.getDate()-30);await downloadWalletStatement(from.toISOString().slice(0,10),to.toISOString().slice(0,10))}catch(e){setError(e instanceof Error?e.message:"Unable to download statement.")}finally{setDownloading(false)}}
 return <WorkspaceShell><PageHeading eyebrow="ACCOUNT ACTIVITY" title="Transactions" description="Review incoming deposits and outgoing payout transfers from your account." action={<button className="secondary" disabled={downloading} onClick={()=>void download()}>{downloading?"Preparing…":"Download 30-day statement"}</button>}/>
 {error&&<p className="error" role="alert">{error}</p>}
 <section className="card transaction-hub" style={{marginTop:20}}>
  <div className="transaction-toolbar"><div className="transaction-tabs" role="tablist" aria-label="Transaction type">{(["ALL","DEPOSITS","PAYOUTS"] as ActivityFilter[]).map(item=><button type="button" role="tab" aria-selected={filter===item} className={filter===item?"transaction-tab active":"transaction-tab"} key={item} onClick={()=>setFilter(item)}>{item==="ALL"?"All activity":item==="DEPOSITS"?"Incoming":"Outgoing"} <span>{item==="ALL"?deposits.length+transfers.length:item==="DEPOSITS"?deposits.length:transfers.length}</span></button>)}</div><label className="transaction-search"><Search size={15}/><input aria-label="Search transactions" placeholder="Search reference, source or status" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
  {loading?<p className="hint">Loading account activity…</p>:<>{(filter==="ALL"||filter==="DEPOSITS")&&<section className="transaction-section"><div className="sectiontitle"><h3>Incoming deposits</h3><span>{filteredDeposits.length} RECORDS</span></div>{filteredDeposits.length?<div className="tablewrap"><table><thead><tr><th>Reference</th><th>Source</th><th>Date</th><th>Amount</th><th>Allocated</th><th>Remainder</th><th>Status</th></tr></thead><tbody>{filteredDeposits.map(row=><tr key={row.id}><td><Link className="text-action" href={`/deposits/${row.id}`}>{row.id.slice(0,8)}</Link></td><td>{row.source==="SIMULATED"?"Simulated test deposit":row.source}</td><td>{when(row.receivedAt)}</td><td>{money(row.amountMinor)}</td><td>{money(row.totalAllocatedMinor)}</td><td>{money(row.remainingMinor)}</td><td><span className={row.source==="SIMULATED"?"badge pending":"badge success"}>{row.status}</span></td></tr>)}</tbody></table></div>:<div className="empty">{deposits.length?"No deposits match your search.":"No deposit activity yet."}</div>}</section>}
  {(filter==="ALL"||filter==="PAYOUTS")&&<section className="transaction-section"><div className="sectiontitle"><h3>Outgoing payout transfers</h3><span>{filteredTransfers.length} RECORDS</span></div>{filteredTransfers.length?<div className="tablewrap"><table><thead><tr><th>Reference</th><th>Date</th><th>Destination / narration</th><th>Amount</th><th>Status</th></tr></thead><tbody>{filteredTransfers.map(t=><tr key={t.id}><td><Link className="text-action" href={`/transfers/${t.id}`}>{t.reference}</Link></td><td>{when(t.createdAt)}</td><td>{t.narration}</td><td>{money(t.amountMinor)}</td><td><span className={t.status.toUpperCase().includes("SUCCESS")?"badge success":t.status.toUpperCase().includes("FAILED")?"badge failed":"badge pending"}>{t.status.replaceAll("_"," ")}</span></td></tr>)}</tbody></table></div>:<div className="empty">{transfers.length?"No payouts match your search.":"No payout transfers yet."}</div>}</section>}
 </>}
 </section>
 <p className="hint" style={{marginTop:16}}>The downloadable CSV contains wallet ledger entries for the selected 30-day period. Simulated deposits are test records only and do not credit wallet balances or represent a bank transfer. Raw bank account and identity information is excluded.</p>
 </WorkspaceShell>;
}
