"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, Beneficiary, Transfer, WalletAccount, createTransfer, getBeneficiaries, getTransfers, getWallets } from "../../lib/api";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
const money=(minor:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:2}).format(minor/100);
const statusLabel=(status:string)=>status.replaceAll("_"," ");
export default function TransfersPage(){
 const router=useRouter();
 const [beneficiaries,setBeneficiaries]=useState<Beneficiary[]>([]),[wallets,setWallets]=useState<WalletAccount[]>([]),[transfers,setTransfers]=useState<Transfer[]>([]);
 const [beneficiaryId,setBeneficiaryId]=useState(""),[walletAccountId,setWalletAccountId]=useState(""),[amount,setAmount]=useState(""),[narration,setNarration]=useState("PaySplit transfer");
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[loadError,setLoadError]=useState(""),[submitError,setSubmitError]=useState(""),[notice,setNotice]=useState("");
 useEffect(()=>{if(!getAccessToken()){router.replace("/login");return}let active=true;Promise.all([getBeneficiaries(),getWallets(),getTransfers()]).then(([b,w,t])=>{if(!active)return;setBeneficiaries(b);setWallets(w.filter(wallet=>wallet.type!=="PAYOUT_HOLD"));setTransfers(t);if(b[0])setBeneficiaryId(b[0].id);const first=w.find(x=>x.balanceMinor>0);if(first)setWalletAccountId(first.id)}).catch(e=>{if(!active)return;if(e instanceof ApiError&&e.status===401){clearAccessToken();router.replace("/login")}else setLoadError(e instanceof Error?e.message:"Unable to load transfer data.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[router]);
 const selectedWallet=wallets.find(w=>w.id===walletAccountId);
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setSubmitError("");setNotice("");const minor=Math.round(Number(amount)*100);if(!beneficiaryId||!walletAccountId||!Number.isSafeInteger(minor)||minor<100||minor%100!==0){setSubmitError("Choose a beneficiary and wallet, then enter a whole-naira amount.");return}if(selectedWallet&&minor>selectedWallet.balanceMinor){setSubmitError("The selected wallet does not have enough available funds.");return}setBusy(true);try{const transfer=await createTransfer({beneficiaryId,walletAccountId,amountMinor:minor,narration:narration.trim()},crypto.randomUUID());setTransfers(current=>[transfer,...current]);setNotice(transfer.status==="PENDING_REVIEW"?"Transfer is awaiting reconciliation. Funds remain reserved; do not submit another transfer for the same payment.":`Transfer status: ${statusLabel(transfer.status)}.`);setAmount("")}catch(e){setSubmitError(e instanceof Error?e.message:"Unable to initiate transfer.")}finally{setBusy(false)}}
 return <WorkspaceShell><PageHeading eyebrow="PAYOUTS" title="Transfers" description="Send spendable wallet funds to a saved Nigerian bank beneficiary."/>
 {loadError&&<p className="error" role="alert">{loadError}</p>}{notice&&<p className="feedback success-feedback" role="status">{notice}</p>}
 <div className="twocol" style={{marginTop:20}}>
 <section className="card"><div className="sectiontitle"><h3>New bank transfer</h3><span className="badge pending">FLUTTERWAVE</span></div>
 {loading?<p className="hint">Loading wallets and beneficiaries…</p>:!beneficiaries.length?<div className="empty">Add a beneficiary first. <Link href="/recipients">Manage recipients</Link></div>:!wallets.length?<div className="empty">Fund your wallet with a verified deposit first. <Link href="/deposits">Add funds</Link></div>:<form onSubmit={submit}>
 <label htmlFor="transfer-beneficiary">Beneficiary</label><select id="transfer-beneficiary" value={beneficiaryId} onChange={e=>setBeneficiaryId(e.target.value)}>{beneficiaries.map(b=><option key={b.id} value={b.id}>{b.accountName} · {b.bankName} · {b.maskedAccountNumber}</option>)}</select>
 <label htmlFor="transfer-wallet">Source wallet</label><select id="transfer-wallet" value={walletAccountId} onChange={e=>setWalletAccountId(e.target.value)}>{wallets.map(w=><option key={w.id} value={w.id}>{w.name} — {money(w.balanceMinor)}</option>)}</select>
 <label htmlFor="transfer-amount">Amount (NGN)</label><input id="transfer-amount" type="number" min="1" step="1" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Enter whole naira"/>
 <label htmlFor="transfer-narration">Narration</label><input id="transfer-narration" maxLength={180} value={narration} onChange={e=>setNarration(e.target.value)}/>
 {submitError&&<p className="error" role="alert">{submitError}</p>}
  <button className="primary full" disabled={busy||!selectedWallet||selectedWallet.balanceMinor===0}>{busy?"Submitting…":"Initiate bank transfer"}</button>
 </form>}
 <div className="infocard card" style={{marginTop:16}}><b>Transfer safety</b><p>PaySplit reserves the wallet amount before calling Flutterwave. The server verifies transfer status from Flutterwave webhooks. Failed transfers are refunded to the same wallet; uncertain responses remain reserved for reconciliation.</p></div>
 </section>
 <section className="card"><div className="sectiontitle"><h3>Transfer history</h3><span>{transfers.length} TRANSFERS</span></div>{loading?<p className="hint">Loading transfers…</p>:transfers.length?transfers.map(t=><div className="allocation" key={t.id}><i/><div className="allocationbody"><b>{money(t.amountMinor)}</b><small>{t.narration} · {t.reference}</small></div><span className={t.status==="SUCCESSFUL"?"badge success":"badge pending"}>{statusLabel(t.status)}</span></div>):<div className="empty">No transfers initiated yet.</div>}</section>
 </div>
 </WorkspaceShell>;
}
