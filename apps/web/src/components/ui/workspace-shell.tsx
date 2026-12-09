"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { clearAccessToken, getAccessToken } from "../../lib/auth";

const items = [
  ["/dashboard", "Dashboard"],
  ["/allocations", "Allocations"],
  ["/deposits", "Deposits"],
  ["/transactions", "Transactions"],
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

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard"><span className="brand-icon">P</span> paysplit</Link>
        <p className="side-label">WORKSPACE</p>
        {items.map(([href, label]) => (
          <Link key={href} className={pathname === href ? "nav-link active" : "nav-link"} href={href}>
            {label}
          </Link>
        ))}
        <div className="side-bottom">
          <div className="tip"><b>Make payday count.</b><p>Your money, with a plan for every naira.</p></div>
          <div className="user"><span className="avatar">PS</span><span><b>Personal workspace</b><small>Private account</small></span>
            <button className="logout" onClick={signOut} aria-label="Sign out">↗</button>
          </div>
        </div>
      </aside>
      <section className="main">
        <header className="topbar"><span>Workspace <i>/</i> {items.find(([href]) => href === pathname)?.[1] ?? "Dashboard"}</span><span className="demo">● SANDBOX / SIMULATION</span></header>
        <div className="content">{children}</div>
      </section>
    </main>
  );
}
