"use client";

import Link from "next/link";
import { ArrowRight, Apple, Play, ShieldCheck, Wallet, ArrowDownLeft, Landmark, PiggyBank, CircleCheck } from "lucide-react";

function DashboardPreview() {
  return (
    <div className="hero-device" aria-label="Illustrative PaySplit dashboard preview">
      <div className="device-screen">
        <div className="device-topbar"><span className="device-logo"><i/> PaySplit</span><div>Dashboard&nbsp;&nbsp;&nbsp; Transactions&nbsp;&nbsp;&nbsp; My Wallet&nbsp;&nbsp;&nbsp; Split Rules</div><span className="device-avatar">P</span></div>
        <div className="device-content">
          <div className="device-welcome"><div><small>YOUR PAYDAY OVERVIEW</small><h3>Good afternoon!</h3><p>Your money, organised around what matters.</p></div><span className="device-create">+ Create Wallet</span></div>
          <div className="device-stats">
            <div><small>AVAILABLE BALANCE</small><b>₦850,000</b><em>Ready to allocate</em></div>
            <div><small>TOTAL ALLOCATED</small><b>₦612,500</b><em>Across your destinations</em></div>
            <div><small>IN YOUR WALLETS</small><b>₦1,610,000</b><em>Savings balance</em></div>
          </div>
          <div className="device-lower">
            <section><div className="device-section-head">Salary allocation & cash flow <span>Last 6 months</span></div><div className="device-chart"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><div className="device-chart-labels"><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Dec</span></div></section>
            <section className="device-partition"><div className="device-section-head">Salary partition</div><div className="device-donut"><b>₦850k</b></div><div className="device-legend"><span><i/> Savings</span><span><i/> Bills</span><span><i/> Remaining</span></div></section>
          </div>
        </div>
      </div>
      <div className="device-base"/>
      <div className="device-glow"/>
    </div>
  );
}

export default function Home() {
  return (
    <main className="landing landing-figma">
      <header className="landing-nav">
        <Link className="landing-brand" href="/"><span className="landing-mark"><i/></span><span>PaySplit</span></Link>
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
        <DashboardPreview/>
      </section>
      <section className="landing-about" id="about"><span>PAYDAY, WITH A PLAN</span><h2>One salary. Clear priorities.</h2><p>Set your destinations, choose how your income is divided, and follow every verified allocation from one workspace.</p><div className="landing-benefits"><article><Wallet/><b>Organise your money</b><small>Create savings wallets around your goals.</small></article><article><Landmark/><b>Choose your destinations</b><small>Set up beneficiaries and allocation rules.</small></article><article><PiggyBank/><b>Stay in control</b><small>Review balances, activity and payout status.</small></article></div></section>
      <section className="landing-how" id="how-it-works"><span>HOW IT WORKS</span><h2>Make every payday intentional.</h2><div><article><b>01</b><h3>Set your destinations</h3><p>Create savings wallets and add the beneficiaries you want to support.</p></article><article><b>02</b><h3>Choose your split rules</h3><p>Decide how much should go to each destination using fixed amounts or percentages.</p></article><article><b>03</b><h3>Follow the flow</h3><p>Review incoming deposits, allocation records and payout activity in one place.</p></article></div></section>
      <section className="landing-bottom" id="contact"><CircleCheck/><h2>Give every payday a plan.</h2><p>Start building an income plan that reflects what matters to you.</p><Link href="/register" className="landing-cta">Get Started <ArrowRight size={16}/></Link><small>Sandbox environment · No real money moves</small></section>
      <footer className="landing-footer"><Link className="landing-brand" href="/"><span className="landing-mark"><i/></span>PaySplit</Link><span>Plan your money. Make payday count.</span><span>© {new Date().getFullYear()} PaySplit</span></footer>
    </main>
  );
}
