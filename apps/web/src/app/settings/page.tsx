"use client";

import Link from "next/link";
import { Bell, Fingerprint, KeyRound, Laptop, ShieldCheck, UserRound, ChevronRight, LogOut } from "lucide-react";
import { WorkspaceShell } from "../../components/ui/workspace-shell";
import { PageHeading } from "../../components/ui/page-heading";

const groups = [
  {
    title: "Main",
    items: [
      { title: "Account details", description: "Your verified name and contact information.", icon: UserRound, status: "Profile API not available", href: null },
      { title: "Notification preferences", description: "Review account alerts delivered inside PaySplit.", icon: Bell, status: "In-app notifications active", href: "/notifications" },
    ],
  },
  {
    title: "Security",
    items: [
      { title: "Change password", description: "Update your account password securely.", icon: KeyRound, status: "Password update API not available", href: null },
      { title: "Two-factor authentication", description: "Add another verification step to sign-in.", icon: ShieldCheck, status: "Not available", href: null },
      { title: "Device management", description: "Review and revoke active sessions.", icon: Laptop, status: "Session management API not available", href: null },
      { title: "Biometrics", description: "Manage biometric sign-in on supported devices.", icon: Fingerprint, status: "Not available", href: null },
    ],
  },
];

export default function SettingsPage() {
  return (
    <WorkspaceShell>
      <PageHeading eyebrow="ACCOUNT & SECURITY" title="Profile & settings" description="Manage account preferences and review the security controls currently available in PaySplit."/>
      <section className="card settings-profile-card" style={{ marginTop: 20 }}>
        <span className="settings-profile-avatar"><UserRound size={22}/></span>
        <div><small>YOUR PAYSplit ACCOUNT</small><h2>Account details</h2><p>Profile information is not yet exposed through the authenticated backend API. We will display your verified name and contact details when that endpoint is available.</p></div>
        <span className="badge pending">PROFILE API PENDING</span>
      </section>
      {groups.map(group => <section className="settings-group card" key={group.title}>
        <div className="sectiontitle"><h3>{group.title}</h3></div>
        {group.items.map(item => {
          const Icon = item.icon;
          const content = <><span className="settings-item-icon"><Icon size={18}/></span><span className="settings-item-copy"><b>{item.title}</b><small>{item.description}</small><em>{item.status}</em></span>{item.href ? <ChevronRight size={17}/> : <span className="settings-unavailable">Unavailable</span>}</>;
          return item.href ? <Link className="settings-item" href={item.href} key={item.title}>{content}</Link> : <article className="settings-item unavailable" key={item.title}>{content}</article>;
        })}
      </section>)}
      <section className="card settings-actions">
        <div><h3>Account actions</h3><p className="hint">Sign out securely from this device. Account deletion is not exposed by the current backend.</p></div>
        <p className="settings-action-note"><LogOut size={15}/> Use the sign-out control in the top navigation to end your current session.</p>
      </section>
      <p className="hint" style={{ marginTop: 14 }}>The current release uses bearer-token authentication. Two-factor authentication, device/session management, password recovery and notification delivery by email or SMS are not represented as active controls because their backend workflows are not available.</p>
    </WorkspaceShell>
  );
}
