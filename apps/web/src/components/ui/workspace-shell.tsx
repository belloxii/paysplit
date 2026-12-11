"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
  UserRound,
  ChevronDown,
  ShieldCheck,
  Split,
  WalletCards,
} from "lucide-react";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { ApiError, getCurrentKycSession } from "../../lib/api";
import { Brand } from "./brand";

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
  const [verificationStatus, setVerificationStatus] = useState<"checking" | "verified" | "unverified" | "unavailable">("checking");

  useEffect(() => {
    if (!getAccessToken()) { router.replace("/login"); return; }
    let active = true;
    getCurrentKycSession().then(session => {
      if (active) setVerificationStatus(session.status === "APPROVED" ? "verified" : "unverified");
    }).catch(error => {
      if (!active) return;
      if (error instanceof ApiError && error.status === 404) setVerificationStatus("unverified");
      else setVerificationStatus("unavailable");
    });
    return () => { active = false; };
  }, [router]);

  function signOut() {
    const confirmed = window.confirm("Are you sure you want to log out of PaySplit?");
    if (!confirmed) return;
    clearAccessToken();
    router.replace("/login");
  }

  const title = [...primaryLinks, ...utilityLinks, ["/profile", "Profile & Settings", UserRound] as const, ["/recipients", "Beneficiaries", WalletCards] as const]
    .find(([href]) => href === pathname)?.[1] ?? (pathname === "/admin/payments" ? "Payment operations" : pathname === "/admin" ? "Admin console" : "PaySplit");

  return (
    <div className="shell figma-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="figma-header">
        <Link className="brand" href="/dashboard">
          <Brand size="md" />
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
          <span className={`kyc-status-badge ${verificationStatus}`} role="status" aria-live="polite">
            {verificationStatus === "checking" ? "CHECKING" : verificationStatus === "verified" ? "✓ VERIFIED" : verificationStatus === "unverified" ? "UNVERIFIED" : "STATUS UNAVAILABLE"}
          </span>
          <details className="header-profile-menu">
            <summary className="header-avatar-trigger" aria-label="Open profile menu">
              <span className="header-avatar"><UserRound size={18} /></span>
              <ChevronDown className="header-avatar-chevron" size={14} />
            </summary>
            <div className="header-profile-dropdown">
              <Link href="/profile" className="profile-menu-item"><UserRound size={16}/>View profile</Link>
              <Link href="/settings" className="profile-menu-item"><Settings size={16} />Account settings</Link>
              <button type="button" className="profile-menu-item profile-menu-logout" onClick={signOut}><LogOut size={16} />Log out</button>
            </div>
          </details>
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
