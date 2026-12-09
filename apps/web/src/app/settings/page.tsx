"use client";
import Link from "next/link";
import { ShieldCheck, Bell, UserRound, LockKeyhole } from "lucide-react";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";
export default function SettingsPage(){
 return <WorkspaceShell><PageHeading eyebrow="PREFERENCES & SECURITY" title="Settings" description="Account and security controls available in the current PaySplit release."/>
 <div className="twocol"><section className="card"><div className="sectiontitle"><h3><UserRound size={17} style={{verticalAlign:"middle",marginRight:8}}/>Profile</h3><span className="badge pending">API PENDING</span></div><p className="hint">Profile details are not yet exposed by the backend. The interface will display your verified account name and contact details when the profile endpoint is available.</p></section>
 <section className="card"><div className="sectiontitle"><h3><ShieldCheck size={17} style={{verticalAlign:"middle",marginRight:8}}/>Identity verification</h3><span className="badge pending">NOT STARTED</span></div><p className="hint">Complete NIN/BVN and liveness checks through the configured Dojah EasyOnboard flow.</p><Link className="secondary linkbutton" href="/kyc">Start identity verification</Link></section>
 <section className="card"><div className="sectiontitle"><h3><Bell size={17} style={{verticalAlign:"middle",marginRight:8}}/>Notifications</h3><span className="badge success">IN-APP ACTIVE</span></div><p className="hint">Deposit, identity-verification and transfer updates appear in your in-app notification centre. Email and SMS delivery are not connected.</p><Link className="secondary linkbutton" href="/notifications">View notifications</Link></section>
 <section className="card"><div className="sectiontitle"><h3><LockKeyhole size={17} style={{verticalAlign:"middle",marginRight:8}}/>Sign-in security</h3><span className="badge pending">BASIC AUTH</span></div><p className="hint">The current app uses bearer-token authentication. Two-factor authentication, session management and secure HttpOnly-cookie migration are not yet implemented.</p><Link className="secondary linkbutton" href="/login">Return to sign-in</Link></section></div>
 </WorkspaceShell>;
}
