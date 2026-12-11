"use client";

import Link from "next/link";
import { ArrowRight, Apple, Play, Wallet, Landmark, PiggyBank, CheckCircle2, Bell, Search } from "lucide-react";
import { Brand } from "../components/ui/brand";

function HeroVisual() {
  return (
    <div className="hero-device" role="img" aria-label="Illustration of the PaySplit salary dashboard on an angled laptop">
      <div className="device-glow" />
      <div className="device-screen">
        <div className="device-topbar">
          <div className="device-logo"><i />Paysplit</div>
          <div className="device-tabs"><span>Dashboard</span><span>Transactions</span><span>My Vaults</span><span>Split Rules</span></div>
          <div className="device-tools"><Search /><Bell /><span className="device-avatar">P</span></div>
        </div>
        <div className="device-dashboard-hero">
          <div><small>WELCOME BACK</small><h3>Good Afternoon, Paul!</h3><p>Saturday, December 25th, 2026</p></div>
          <div className="device-notice"><small>Notification</small><b>Keep your financial goals on track.</b><span>View all notifications →</span></div>
          <button type="button">+ Create Wallet</button>
        </div>
        <div className="device-content">
          <div className="device-stats">
            <div><small>UNALLOCATED BALANCE</small><b>₦850,000</b><em>Direct deposit · Available</em></div>
            <div><small>SPLIT ALLOCATION</small><b>₦612,500</b><em>72% of salary</em></div>
            <div><small>TOTAL IN VAULTS</small><b>₦1,610,000</b><em>4 target pockets</em></div>
            <div><small>NEXT SPLIT RUN</small><b>Nov 25, 2026</b><em className="device-status">Unavailable</em></div>
          </div>
          <div className="device-lower">
            <section>
              <div className="device-section-head">Salary Allocation &amp; Split Cash Flow <span>Dec 01 - Dec 30⌄</span></div>
              <div className="device-chart">{Array.from({length:14},(_,i)=><i key={i} style={{"--h":`${28+(i*17)%60}%`} as React.CSSProperties}/>)}</div>
              <div className="device-chart-labels"><span>Dec 01</span><span>Dec 08</span><span>Dec 15</span><span>Dec 22</span><span>Dec 30</span></div>
            </section>
            <section>
              <div className="device-section-head">Salary Partition <span>Edit rule ›</span></div>
              <div className="device-donut"><b>₦237,500</b></div>
              <div className="device-legend"><span><i/> Savings vaults</span><span><i/> Beneficiaries</span><span><i/> Unallocated</span></div>
            </section>
          </div>
        </div>
      </div>
      <div className="device-base" />
    </div>
  );
}

export default function Home() {
  return (
    <main className="landing landing-figma">
      <header className="landing-nav">
        <Link className="landing-brand" href="/"><Brand size="md" tone="inverse" /></Link>
        <nav aria-label="Main navigation">
          <a href="#about">About PaySplit</a><a href="#how-it-works">Blog</a><a href="#contact">Contact</a>
        </nav>
        <div className="landing-actions">
          <Link href="/login" className="landing-login">Login <ArrowRight size={15}/></Link>
          <Link href="/register" className="landing-cta">Get Started <ArrowRight size={15}/></Link>
        </div>
      </header>
      <section className="landing-hero">
        <div className="landing-copy">
          <h1>We automate<br/>salary partitions<br/>that ignite<br/>financial clarity.</h1>
          <div className="landing-downloads" aria-label="Mobile apps">
            <span className="store-badge" title="Mobile app coming soon"><Apple size={24}/><span><small>Download on the</small><b>App Store</b></span></span>
            <span className="store-badge" title="Mobile app coming soon"><Play size={22} fill="currentColor"/><span><small>Download on the</small><b>Google play</b></span></span>
          </div>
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
