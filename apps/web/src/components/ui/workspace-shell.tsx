"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Search,
  X,
  CheckCheck,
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
import { ApiError, AppNotification, getCurrentKycSession, getNotifications, getProfile, markNotificationRead } from "../../lib/api";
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
  const [profileFullName, setProfileFullName] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState("");
  const [markingNotification, setMarkingNotification] = useState<string | null>(null);
  const profileMenuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function closeProfileMenu(event: PointerEvent) {
      const menu = profileMenuRef.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    function closeProfileMenuOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && profileMenuRef.current?.open) {
        profileMenuRef.current.open = false;
        profileMenuRef.current.querySelector<HTMLSummaryElement>("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", closeProfileMenu);
    document.addEventListener("keydown", closeProfileMenuOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeProfileMenu);
      document.removeEventListener("keydown", closeProfileMenuOnEscape);
    };
  }, []);

  useEffect(() => {
    let active = true;
    getProfile().then(profile => {
      if (active) setProfileFullName(profile.fullName?.trim() ?? "");
    }).catch(() => {
      // Keep the profile menu usable if the profile endpoint is temporarily unavailable.
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!getAccessToken()) {
      clearAccessToken();
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    let active = true;
    getCurrentKycSession().then(session => {
      if (active) setVerificationStatus(session.status === "APPROVED" ? "verified" : "unverified");
    }).catch(error => {
      if (!active) return;
      if (error instanceof ApiError && error.status === 404) setVerificationStatus("unverified");
      else setVerificationStatus("unavailable");
    });
    return () => { active = false; };
  }, [pathname, router]);

  useEffect(() => {
    let active = true;
    setNotificationsLoading(true);
    getNotifications().then(items => { if (active) setNotifications(items); }).catch(cause => { if (active) setNotificationsError(cause instanceof Error ? cause.message : "Unable to load notifications."); }).finally(() => { if (active) setNotificationsLoading(false); });
    return () => { active = false; };
  }, []);

  const unreadCount = notifications.filter(item => !item.readAt).length;
  const searchItems = [...primaryLinks, ...utilityLinks, ["/profile", "Profile & Settings", UserRound] as const, ["/recipients", "Beneficiaries", WalletCards] as const]
    .filter(([href, label]) => `${label} ${href}`.toLowerCase().includes(searchQuery.toLowerCase()));

  async function handleMarkNotificationRead(item: AppNotification) {
    setMarkingNotification(item.id);
    setNotificationsError("");
    try {
      const updated = await markNotificationRead(item.id);
      setNotifications(current => current.map(entry => entry.id === updated.id ? updated : entry));
    } catch (cause) {
      setNotificationsError(cause instanceof Error ? cause.message : "Unable to update notification.");
    } finally { setMarkingNotification(null); }
  }

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/dashboard");
  }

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
          <div className="header-popover-wrap header-search-wrap">
            <button type="button" className="header-icon" aria-label="Search PaySplit" aria-expanded={searchOpen} onClick={() => { setSearchOpen(value => !value); setNotificationsOpen(false); setSearchQuery(""); }}><Search size={18}/></button>
            {searchOpen && <div className="header-popover search-popover"><div className="header-popover-heading"><b>Search PaySplit</b><button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={16}/></button></div><input autoFocus value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="Search pages and tools…" aria-label="Search pages and tools"/><div className="header-search-results">{searchItems.length ? searchItems.slice(0,8).map(([href,label,Icon]) => <Link href={href} key={href} onClick={() => setSearchOpen(false)}><Icon size={15}/>{label}</Link>) : <p>No matching pages found.</p>}</div></div>}
          </div>
          <div className="header-popover-wrap header-notification-wrap">
            <button type="button" className="header-icon header-notification-trigger" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} aria-expanded={notificationsOpen} onClick={() => { setNotificationsOpen(value => !value); setSearchOpen(false); if (!notifications.length) { setNotificationsLoading(true); getNotifications().then(setNotifications).catch(error => setNotificationsError(error instanceof Error ? error.message : "Unable to load notifications.")).finally(() => setNotificationsLoading(false)); } }}><Bell size={18}/>{unreadCount > 0 && <span className="header-notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}</button>
            {notificationsOpen && <div className="header-popover notification-popover"><div className="header-popover-heading"><div><b>Notifications</b><small>{unreadCount} unread</small></div><button type="button" aria-label="Close notifications" onClick={() => setNotificationsOpen(false)}><X size={16}/></button></div>{notificationsError && <p className="header-popover-error">{notificationsError}</p>}{notificationsLoading ? <p className="header-popover-empty">Loading notifications…</p> : notifications.length ? <div className="header-notification-list">{notifications.slice(0,5).map(item => <article className={item.readAt ? "header-notification-item read" : "header-notification-item"} key={item.id}><div><b>{item.title}</b><p>{item.body}</p><small>{new Intl.DateTimeFormat("en-NG",{dateStyle:"medium",timeStyle:"short"}).format(new Date(item.createdAt))}</small></div>{!item.readAt && <button type="button" disabled={markingNotification===item.id} onClick={() => void handleMarkNotificationRead(item)} aria-label={`Mark ${item.title} as read`}><CheckCheck size={15}/></button>}</article>)}</div> : <p className="header-popover-empty">You’re all caught up. No notifications yet.</p>}<Link className="header-popover-footer" href="/notifications" onClick={() => setNotificationsOpen(false)}>View all notifications</Link></div>}
          </div>
          <span className={`kyc-status-badge ${verificationStatus}`} role="status" aria-live="polite">
            {verificationStatus === "checking" ? "CHECKING" : verificationStatus === "verified" ? "✓ VERIFIED" : verificationStatus === "unverified" ? "UNVERIFIED" : "STATUS UNAVAILABLE"}
          </span>
          <details className="header-profile-menu" ref={profileMenuRef}>
            <summary className="header-avatar-trigger" aria-label="Open profile menu">
              <span className="header-avatar"><UserRound size={18} /></span>
              <ChevronDown className="header-avatar-chevron" size={14} />
            </summary>
            <div className="header-profile-dropdown">
              <div className="profile-menu-identity">{profileFullName || "Your PaySplit account"}</div>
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
        <div className="figma-page-context"><div className="figma-page-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><b>{title}</b></div><button type="button" className="secondary small breadcrumb-back-button" onClick={goBack}><ArrowLeft size={14} />Back</button></div>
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
