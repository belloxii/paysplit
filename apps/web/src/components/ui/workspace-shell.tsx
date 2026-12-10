"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Split,
  WalletCards,
} from "lucide-react";
import { clearAccessToken, getAccessToken } from "../../lib/auth";

const primaryLinks = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/transactions", "Transactions", ArrowLeftRight],
  ["/destinations", "Destinations", WalletCards],
  ["/allocations", "Split Rules", Split],
] as const;

const utilityLinks = [
  ["/onboarding", "Setup checklist", ClipboardList],
  ["/salary", "Salary schedule", CalendarClock],
  ["/deposits", "Deposits", ArrowDownToLine],
  ["/transfers", "Transfers", ArrowUpRight],
  ["/kyc", "Identity verification", ShieldCheck],
  ["/notifications", "Notifications", Bell],
  ["/analytics", "Analytics", ClipboardList],
  ["/settings", "Settings", Settings],
] as const;

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!getAccessToken()) router.replace("/login");
  }, [router]);

  function signOut() {
    clearAccessToken();
    router.replace("/login");
  }

  const title = [...primaryLinks, ...utilityLinks, ["/recipients", "Beneficiaries", WalletCards] as const]
    .find(([href]) => href === pathname)?.[1] ?? (pathname === "/admin/payments" ? "Payment operations" : pathname === "/admin" ? "Admin console" : "PaySplit");

  return (
    <div className="shell figma-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="figma-header">
        <Link className="brand" href="/dashboard">
          <span className="brandicon"><Split size={19} /></span>
          <span>PaySplit</span>
        </Link>
        <nav className="primary-nav" aria-label="Main navigation">
          {primaryLinks.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={pathname === href || (href === "/destinations" && (pathname === "/wallets" || pathname === "/recipients")) ? "navlink active" : "navlink"}
            >
              <Icon size={16} />{label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <Link className="header-icon" href="/notifications" aria-label="Notifications"><Bell size={18} /></Link>
          <Link className="header-account" href="/settings">Account</Link>
          <button className="header-icon" onClick={signOut} aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </header>
      <div className="utility-nav" aria-label="Account tools">
        {utilityLinks.map(([href, label, Icon]) => (
          <Link key={href} href={href} className={pathname === href ? "utility-link active" : "utility-link"}>
            <Icon size={14} />{label}
          </Link>
        ))}
        <span className="sandbox-label">SANDBOX · TEST ENVIRONMENT</span>
      </div>
      <main className="figma-main" id="main-content" tabIndex={-1}>
        <div className="figma-page-context"><span>Workspace</span><span aria-hidden="true">/</span><b>{title}</b></div>
        <div className="content">{children}</div>
      </main>
      <nav className="bottomnav figma-bottomnav" aria-label="Mobile navigation">
        {primaryLinks.map(([href, label, Icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={pathname === href || (href === "/destinations" && (pathname === "/wallets" || pathname === "/recipients")) ? "active" : ""}
          >
            <Icon size={19} /><small>{href === "/dashboard" ? "Home" : href === "/transactions" ? "History" : href === "/destinations" ? "Destination" : label}</small>
          </Link>
        ))}
      </nav>
    </div>
  );
}
