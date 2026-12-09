"use client";
import { useState } from "react";
import { Users, ShieldCheck } from "lucide-react";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
export default function RecipientsPage(){
 const [query,setQuery]=useState("");
 return <WorkspaceShell><PageHeading eyebrow="PAYEES & BENEFICIARIES" title="Recipients" description="Manage the people and bank accounts your salary rules can pay."/>
 <section className="card"><div className="sectiontitle"><h3>Beneficiary directory</h3><span className="badge pending">NOT CONNECTED</span></div>
 <input className="search" aria-label="Search beneficiaries" placeholder="Search recipients (directory not connected yet)" value={query} onChange={e=>setQuery(e.target.value)}/>
 <div className="empty"><span><Users size={20}/></span><div><b>{query?"No beneficiary records to search":"Beneficiary management is not available yet"}</b><p>The current API does not expose beneficiary creation, bank-account resolution or beneficiary listing. No sample recipients are shown as real account data.</p></div></div>
 <div className="infocard card" style={{marginTop:16}}><h3><ShieldCheck size={17} style={{verticalAlign:"middle",marginRight:8}}/>Before transfers can be enabled</h3><p>PaySplit must add a verified bank directory, account-name enquiry, beneficiary ownership checks, approval controls and an auditable transfer lifecycle. A saved allocation label is not a bank beneficiary.</p></div>
 </section></WorkspaceShell>;
}
