"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeftRight, ArrowUpRight, Bell, CalendarClock, CreditCard, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Split, Users, WalletCards, X, Gauge } from "lucide-react";
import { clearAccessToken, getAccessToken } from "../../lib/auth";

const links = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/allocations", "Allocations", Split],
  ["/salary", "Salary schedule", CalendarClock],
  ["/recipients", "Recipients", Users],
  ["/wallets", "Savings wallets", WalletCards],
  ["/kyc", "Verify identity", ShieldCheck],
  ["/deposits", "Deposits", CreditCard],
  ["/transfers", "Transfers", ArrowUpRight],
  ["/notifications", "Notifications", Bell],
  ["/transactions", "Transactions", ArrowLeftRight],
  ["/settings", "Settings", Settings],
  ["/admin", "Admin console", Gauge],
  ["/admin/payments", "Payment operations", CreditCard],
] as const;

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!getAccessToken()) router.replace("/login"); }, [router]);
  function signOut() { clearAccessToken(); router.replace("/login"); }
  const title = links.find(([href]) => href === pathname)?.[1] ?? (pathname === "/admin/payments" ? "Payment operations" : "Dashboard");
  return <div className="shell">
    <aside className={open ? "sidebar open" : "sidebar"}>
      <Link className="brand" href="/dashboard"><span className="brandicon"><Split size={19}/></span>PaySplit</Link>
      <small className="navlabel">WORKSPACE</small>
      {links.map(([href, label, Icon]) => <Link key={href} onClick={() => setOpen(false)} className={pathname === href ? "navlink active" : "navlink"} href={href}><Icon size={17}/>{label}</Link>)}
      <div className="sidebottom">
        <div className="helpcard"><b>Make payday count.</b><p>Your money, with a plan for every naira.</p><span className="hint">Sandbox environment</span></div>
        <button className="navlink" onClick={signOut}><LogOut size={17}/>Sign out</button>
        <div className="profile"><span className="avatar">PS</span><span><b>PaySplit account</b><small>Authenticated workspace</small></span></div>
      </div>
    </aside>
    <section className="main">
      <header className="topbar"><div className="topleft"><button className="iconbtn mobilemenu" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button><span>Workspace / <b>{title}</b></span></div><span className="badge pending">SANDBOX · TEST DATA</span></header>
      <main className="content">{children}</main>
    </section>
    <nav className="bottomnav">{links.filter(([href]) => ["/dashboard", "/allocations", "/deposits", "/transactions"].includes(href)).map(([href,label,Icon]) => <Link key={href} href={href} className={pathname === href ? "active" : ""}><Icon size={18}/><small>{label}</small></Link>)}</nav>
  </div>;
}
