"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { Brand } from "../ui/brand";
import { clearAccessToken, getAccessToken } from "../../lib/auth";
import { ApiError, getProfile } from "../../lib/api";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [fullName, setFullName] = useState("Administrator");

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace("/login?next=" + encodeURIComponent(pathname));
      return;
    }
    let active = true;
    getProfile().then(profile => {
      if (active) setFullName(profile.fullName?.trim() || "Administrator");
    }).catch(cause => {
      if (cause instanceof ApiError && cause.status === 401) {
        clearAccessToken();
        router.replace("/login");
      }
    });
    return () => { active = false; };
  }, [pathname, router]);

  function signOut() {
    clearAccessToken();
    router.replace("/login");
  }

  return (
    <div className="admin-layout">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="admin-header">
        <Link className="brand" href="/admin" aria-label="PaySplit admin overview"><Brand size="md"/></Link>
        <nav className="admin-nav" aria-label="Admin navigation">
          <Link href="/admin" aria-current={pathname === "/admin" ? "page" : undefined} className={pathname === "/admin" ? "active" : ""}>Overview</Link>
          <Link href="/admin/users" aria-current={pathname.startsWith("/admin/users") ? "page" : undefined} className={pathname.startsWith("/admin/users") ? "active" : ""}>Manage Users</Link>
          <Link href="/admin/settings" aria-current={pathname === "/admin/settings" ? "page" : undefined} className={pathname === "/admin/settings" ? "active" : ""}>Settings</Link>
        </nav>
        <div className="admin-header-actions">
          <span className="admin-profile"><UserRound size={16}/>{fullName}</span>
          <button type="button" className="secondary" onClick={signOut}><LogOut size={15}/> Sign out</button>
        </div>
      </header>
      <main id="main-content" className="admin-main">{children}</main>
    </div>
  );
}
