"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Brand } from "./brand";

/** One public navigation header shared by the landing, login and registration pages. */
export function PublicHeader() {
  return (
    <header className="landing-nav">
      <Link className="landing-brand" href="/" aria-label="PaySplit home">
        <Brand size="md" tone="inverse" />
      </Link>
      <nav aria-label="Main navigation">
        <Link href="/#about">About PaySplit</Link>
        <Link href="/#how-it-works">How It Works</Link>
        <Link href="/#contact">Contact</Link>
      </nav>
      <div className="landing-actions">
        <Link href="/login" className="landing-login">Login <ArrowRight size={15}/></Link>
        <Link href="/register" className="landing-cta">Get Started <ArrowRight size={15}/></Link>
      </div>
    </header>
  );
}
