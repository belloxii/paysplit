"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppNotification, getNotifications, markNotificationRead } from "../../lib/api";
import { getAccessToken } from "../../lib/auth";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
export default function NotificationsPage(){
 const router=useRouter();const [items,setItems]=useState<AppNotification[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{if(!getAccessToken()){router.replace("/login");return}let active=true;getNotifications().then(data=>{if(active)setItems(data)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load notifications.")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[router]);
 async function markRead(item:AppNotification){try{const updated=await markNotificationRead(item.id);setItems(current=>current.map(n=>n.id===updated.id?updated:n))}catch(e){setError(e instanceof Error?e.message:"Unable to update notification.")}}
 return <WorkspaceShell><PageHeading eyebrow="ACCOUNT UPDATES" title="Notifications" description="In-app updates about verified deposits, identity checks and bank transfers."/>
 {error&&<p className="error" role="alert">{error}</p>}
 <section className="card" style={{marginTop:20}}><div className="sectiontitle"><h3>Recent notifications</h3><span>{items.filter(n=>!n.readAt).length} UNREAD</span></div>{loading?<p className="hint">Loading notifications…</p>:items.length?items.map(item=><article className={item.readAt?"notification read":"notification"} key={item.id}><div className="notificationbody"><b>{item.title}</b><p>{item.body}</p><small>{new Intl.DateTimeFormat("en-NG",{dateStyle:"medium",timeStyle:"short"}).format(new Date(item.createdAt))} · {item.type}</small></div>{!item.readAt&&<button className="text-action" onClick={()=>void markRead(item)}>Mark read</button>}</article>):<div className="empty">No notifications yet. Important account updates will appear here.</div>}</section>
 <p className="hint" style={{marginTop:16}}>These are in-app notifications. Email and SMS delivery are not connected in this release.</p>
 </WorkspaceShell>;
}
