"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, Bank, Beneficiary, ResolvedBeneficiary, createBeneficiary, getBanks, getBeneficiaries, resolveBeneficiary } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
export default function RecipientsPage(){
 const router=useRouter();
 const [banks,setBanks]=useState<Bank[]>([]),[items,setItems]=useState<Beneficiary[]>([]);
 const [bankCode,setBankCode]=useState(""),[accountNumber,setAccountNumber]=useState(""),[resolved,setResolved]=useState<ResolvedBeneficiary|null>(null);
 const [query,setQuery]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 useEffect(()=>{if(!getAccessToken()){router.replace("/login");return}let active=true;Promise.all([getBanks(),getBeneficiaries()]).then(([b,i])=>{if(active){setBanks(b);setItems(i);if(b.length)setBankCode(b[0].code)}}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){clearAccessToken();router.replace("/login")}else setError(e instanceof Error?e.message:"Unable to load beneficiary data.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[router]);
 const filtered=useMemo(()=>items.filter(i=>`${i.accountName} ${i.bankName} ${i.maskedAccountNumber}`.toLowerCase().includes(query.toLowerCase())),[items,query]);
 async function resolve(event:FormEvent<HTMLFormElement>){event.preventDefault();setError("");setNotice("");setResolved(null);if(!/^\d{10}$/.test(accountNumber)){setError("Enter a valid 10-digit Nigerian account number.");return}setBusy(true);try{setResolved(await resolveBeneficiary(bankCode,accountNumber))}catch(e){setError(e instanceof Error?e.message:"Unable to verify this bank account.")}finally{setBusy(false)}}
 async function save(){if(!resolved)return;setError("");setNotice("");setBusy(true);try{const beneficiary=await createBeneficiary(resolved.bankCode,resolved.accountNumber);setItems(current=>[beneficiary,...current.filter(i=>i.id!==beneficiary.id)]);setResolved(null);setAccountNumber("");setNotice("Verified bank beneficiary saved. Account number is encrypted at rest.");}catch(e){setError(e instanceof Error?e.message:"Unable to save beneficiary.")}finally{setBusy(false)}}
 return <WorkspaceShell><PageHeading eyebrow="PAYEES & BENEFICIARIES" title="Recipients" description="Resolve Nigerian bank accounts and securely save verified beneficiaries."/>
 {(error||notice)&&<p className={error?"error":"feedback success-feedback"} role="status">{error||notice}</p>}
 <div className="twocol" style={{marginTop:20}}>
 <section className="card"><div className="sectiontitle"><h3>Add a bank beneficiary</h3><span className="badge pending">FLUTTERWAVE</span></div><form onSubmit={resolve}><label htmlFor="beneficiary-bank">Bank</label><select id="beneficiary-bank" value={bankCode} onChange={e=>{setBankCode(e.target.value);setResolved(null)}} disabled={loading||busy}><option value="">Choose a bank</option>{banks.map(b=><option key={b.code} value={b.code}>{b.name}</option>)}</select><label htmlFor="beneficiary-account">Account number</label><input id="beneficiary-account" inputMode="numeric" maxLength={10} value={accountNumber} onChange={e=>{setAccountNumber(e.target.value.replace(/\D/g,"").slice(0,10));setResolved(null)}} placeholder="10-digit account number"/><button className="primary full" disabled={busy||loading||!bankCode||accountNumber.length!==10}>{busy?"Checking…":"Resolve account name"}</button></form>
 {resolved&&<div className="infocard card" style={{marginTop:16}}><small>ACCOUNT NAME CONFIRMED</small><h3>{resolved.accountName}</h3><p>{resolved.bankName} · {resolved.accountNumber}</p><button className="secondary" disabled={busy} onClick={()=>void save()}>{busy?"Saving…":"Confirm and save beneficiary"}</button></div>}
 <p className="hint">Identity verification must be approved before a beneficiary can be saved. Account numbers are encrypted at rest and only masked values are returned in the beneficiary list.</p><Link className="text-action" href="/kyc">Complete identity verification</Link></section>
 <section className="card"><div className="sectiontitle"><h3>Saved beneficiaries</h3><span>{items.length} RECIPIENTS</span></div><input className="search" aria-label="Search beneficiaries" placeholder="Search name or bank" value={query} onChange={e=>setQuery(e.target.value)}/>{loading?<p className="hint">Loading beneficiaries…</p>:filtered.length?filtered.map(item=><div className="allocation" key={item.id}><i/><div className="allocationbody"><b>{item.accountName}</b><small>{item.bankName} · {item.maskedAccountNumber}</small></div><span className="badge success">VERIFIED</span></div>):<div className="empty">{items.length?"No matching beneficiaries.":"No beneficiaries saved yet."}</div>}</section>
 </div>
 <p className="hint" style={{marginTop:18}}>Saving a beneficiary does not send money. Payout transfers remain disabled until PaySplit has an available wallet balance, transfer approval controls and a fully tested payout lifecycle.</p>
 </WorkspaceShell>;
}
