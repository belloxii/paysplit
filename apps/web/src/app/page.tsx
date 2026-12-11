"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Apple, Play, ShieldCheck, Wallet, Landmark, PiggyBank, CheckCircle2 } from "lucide-react";
import { Brand } from "../components/ui/brand";

function HeroVisual() {
  return (
    <div className="landing-visual landing-visual--figma">
      <Image
        src="/images/paysplit-hero.webp"
        alt="PaySplit dashboard displayed on a laptop"
        width={600}
        height={497}
        priority
        sizes="(max-width: 900px) 100vw, 60vw"
      />
    </div>
  );
}

export default function Home() {
  return (
    <main className="landing landing-figma">
      <header className="landing-nav">
        <Link className="landing-brand" href="/"><Brand size="md" tone="inverse" /></Link>
        <nav aria-label="Main navigation"><a href="#about">About PaySplit</a><a href="#how-it-works">Blog</a><a href="#contact">Contact</a></nav>
        <div className="landing-actions"><Link href="/login" className="landing-login">Login <ArrowRight size={15}/></Link><Link href="/register" className="landing-cta">Get Started <ArrowRight size={15}/></Link></div>
      </header>
      <section className="landing-hero">
        <div className="landing-copy">
          <h1>We automate<br/>salary partitions<br/>that ignite<br/>financial clarity.</h1>
          <div className="landing-downloads" aria-label="Mobile apps">
            <span className="store-badge" title="Mobile app coming soon"><Apple size={24}/><span><small>Download on the</small><b>App Store</b></span></span>
            <span className="store-badge" title="Mobile app coming soon"><Play size={22} fill="currentColor"/><span><small>Download on the</small><b>Google play</b></span></span>
          </div>
          <p className="landing-sandbox"><ShieldCheck size={14}/> Sandbox preview · No real money movement</p>
        </div>
        <HeroVisual/>
      </section>
      <section className="landing-about" id="about"><span>PAYDAY, WITH A PLAN</span><h2>One salary. Clear priorities.</h2><p>Set your destinations, choose how your income is divided, and follow every verified allocation from one workspace.</p><div className="landing-benefits"><article><Wallet/><b>Organise your money</b><small>Create savings wallets around your goals.</small></article><article><Landmark/><b>Choose your destinations</b><small>Set up beneficiaries and allocation rules.</small></article><article><PiggyBank/><b>Stay in control</b><small>Review balances, activity and payout status.</small></article></div></section>
      <section className="landing-how" id="how-it-works"><span>HOW IT WORKS</span><h2>Make every payday intentional.</h2><div><article><b>01</b><h3>Set your destinations</h3><p>Create savings wallets and add the beneficiaries you want to support.</p></article><article><b>02</b><h3>Choose your split rules</h3><p>Decide how much should go to each destination using fixed amounts or percentages.</p></article><article><b>03</b><h3>Follow the flow</h3><p>Review incoming deposits, allocation records and payout activity in one place.</p></article></div></section>
      <section className="landing-bottom" id="contact"><CheckCircle2/><h2>Give every payday a plan.</h2><p>Start building an income plan that reflects what matters to you.</p><Link href="/register" className="landing-cta">Get Started <ArrowRight size={16}/></Link><small>Sandbox environment · No real money moves</small></section>
      <footer className="landing-footer"><Link className="landing-brand" href="/"><Brand size="md" tone="inverse" /></Link><span>Plan your money. Make payday count.</span><span>© {new Date().getFullYear()} PaySplit</span></footer>
    </main>
  );
}
