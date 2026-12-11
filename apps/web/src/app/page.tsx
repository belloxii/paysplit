"use client";

import Link from "next/link";
import { ArrowRight, Wallet, Landmark, PiggyBank, CheckCircle2, Bell, Search } from "lucide-react";
import { Brand } from "../components/ui/brand";
import { PublicHeader } from "../components/ui/public-header";

function AppleStoreIcon() {
  return (
    <svg className="store-brand-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M17.05 12.54c-.02-2.3 1.88-3.4 1.97-3.45a4.24 4.24 0 0 0-3.34-1.8c-1.4-.15-2.76.84-3.47.84-.72 0-1.82-.82-3-.8a4.43 4.43 0 0 0-3.73 2.27c-1.6 2.78-.4 6.87 1.13 9.12.76 1.1 1.65 2.33 2.83 2.29 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.78.74 2.98.71 1.23-.02 2-1.1 2.74-2.21a9.8 9.8 0 0 0 1.25-2.57 3.98 3.98 0 0 1-2.33-3.66ZM14.77 5.8a4.05 4.05 0 0 0 .93-2.9 4.12 4.12 0 0 0-2.67 1.38 3.84 3.84 0 0 0-.96 2.8 3.4 3.4 0 0 0 2.7-1.28Z"/>
    </svg>
  );
}

function GooglePlayIcon() {
  return (
    <svg className="store-brand-icon google-play-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#34A853" d="M3.5 2.7c-.3.35-.5.86-.5 1.5v15.6c0 .64.2 1.15.5 1.5L12.2 12 3.5 2.7Z"/>
      <path fill="#4285F4" d="m3.5 2.7 10.8 6.9 3.1-3.1L5.5 1.1c-.8-.5-1.55-.35-2 .2Z"/>
      <path fill="#FBBC04" d="m14.3 9.6 4.4 2.8c1 .6 1 1.6 0 2.2l-4.4 2.8-3.1-5.4 3.1-2.4Z"/>
      <path fill="#EA4335" d="m3.5 21.3 10.8-6.9 3.1 3.1-11.9 5.4c-.8.5-1.55.35-2-.2Z"/>
    </svg>
  );
}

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
          <span className="device-create">+ Create Wallet</span>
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
              <div className="device-chart">{Array.from({length:14},(_,i)=><i key={i}/>)}</div>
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
      <PublicHeader />
      <section className="landing-hero">
        <div className="landing-copy">
          <h1>We automate<br/>salary partitions<br/>that ignite<br/>financial clarity.</h1>
          <div className="landing-downloads" aria-label="Mobile apps">
            <span className="store-badge" title="iOS app coming soon"><AppleStoreIcon/><span><small>Download on the</small><b>App Store</b></span></span>
            <span className="store-badge" title="Android app coming soon"><GooglePlayIcon/><span><small>GET IT ON</small><b>Google Play</b></span></span>
          </div>
        </div>
        <HeroVisual/>
      </section>
      <section className="landing-card-section" aria-labelledby="landing-card-title">
        <div className="landing-card-copy">
          <span>PAYMENTS, WITH MORE CLARITY</span>
          <h2 id="landing-card-title">A card experience that keeps your money in view.</h2>
          <p>Meet the PaySplit virtual card concept: a clean, simple way to see the card experience alongside the salary plan you build.</p>
          <ul className="landing-card-points">
            <li><CheckCircle2 size={17}/> A clear view of your card details</li>
            <li><CheckCircle2 size={17}/> Designed to sit alongside your money plan</li>
            <li><CheckCircle2 size={17}/> A consistent PaySplit experience</li>
          </ul>
          <small className="landing-card-note">Virtual card preview · Availability to be announced</small>
          <Link href="/register" className="landing-cta">Get started <ArrowRight size={16}/></Link>
        </div>
        <div className="landing-card-stage" aria-label="Illustration of PaySplit virtual payment cards">
          <div className="landing-card landing-card-back landing-card-back-blue">
            <span className="landing-card-brand"><i/>PaySplit</span>
            <span className="landing-card-contactless">)))</span>
            <span className="landing-card-back-label">PAYMENTS, MADE CLEAR</span>
          </div>
          <div className="landing-card landing-card-back landing-card-back-dark">
            <span className="landing-card-contactless">)))</span>
            <span className="landing-card-back-label">YOUR MONEY, YOUR PLAN</span>
          </div>
          <div className="landing-card landing-card-front">
            <div className="landing-card-top">
              <span className="landing-card-brand"><i/>PaySplit</span>
              <span className="landing-card-contactless">)))</span>
            </div>
            <div className="landing-card-chip"><i/><i/><i/><i/></div>
            <div className="landing-card-number">•••• &nbsp; •••• &nbsp; •••• &nbsp; 4829</div>
            <div className="landing-card-bottom">
              <span><small>CARDHOLDER</small><b>PAYSplit MEMBER</b></span>
              <span><small>VALID THRU</small><b>MM / YY</b></span>
              <b className="landing-card-virtual">VIRTUAL</b>
            </div>
          </div>
          <span className="landing-card-orbit landing-card-orbit-one"/>
          <span className="landing-card-orbit landing-card-orbit-two"/>
        </div>
      </section>
      <section className="landing-about" id="about"><span>PAYDAY, WITH A PLAN</span><h2>One salary. Clear priorities.</h2><p>Set your destinations, choose how your income is divided, and follow every verified allocation from one workspace.</p><div className="landing-benefits"><article><Wallet/><b>Organise your money</b><small>Create savings wallets around your goals.</small></article><article><Landmark/><b>Choose your destinations</b><small>Set up beneficiaries and allocation rules.</small></article><article><PiggyBank/><b>Stay in control</b><small>Review balances, activity and payout status.</small></article></div></section>
      <section className="landing-how" id="how-it-works"><span>HOW IT WORKS</span><h2>Make every payday intentional.</h2><div><article><b>01</b><h3>Set your destinations</h3><p>Create savings wallets and add the beneficiaries you want to support.</p></article><article><b>02</b><h3>Choose your split rules</h3><p>Decide how much should go to each destination using fixed amounts or percentages.</p></article><article><b>03</b><h3>Follow the flow</h3><p>Review incoming deposits, allocation records and payout activity in one place.</p></article></div></section>
      <section className="landing-bottom" id="contact"><CheckCircle2/><h2>Give every payday a plan.</h2><p>Start building an income plan that reflects what matters to you.</p><Link href="/register" className="landing-cta">Get Started <ArrowRight size={16}/></Link><small>Sandbox environment · No real money moves</small></section>
      <footer className="landing-footer"><Link className="landing-brand" href="/"><Brand size="md" tone="inverse" /></Link><span>Plan your money. Make payday count.</span><span>© {new Date().getFullYear()} PaySplit</span></footer>
    </main>
  );
}
