import Link from "next/link";
import { ArrowRight, ArrowDownToLine, ShieldCheck, SlidersHorizontal, WalletCards, CheckCircle2, Sparkles } from "lucide-react";

const features = [
  { icon: SlidersHorizontal, title: "Your rules, your priorities", text: "Choose fixed amounts or percentages and decide where each part of your income should go." },
  { icon: WalletCards, title: "One plan, many destinations", text: "Organise savings wallets and beneficiary payouts around the goals that matter to you." },
  { icon: ShieldCheck, title: "A clearer view of your money", text: "Track deposits, allocations and transfers with a transparent activity history." },
];

export default function Home() {
  return <main className="landing">
    <header className="landing-nav">
      <Link className="landing-brand" href="/"><span className="landing-mark">P</span>PaySplit</Link>
      <nav><a href="#how-it-works">How it works</a><a href="#features">Features</a></nav>
      <div className="landing-actions"><Link href="/login" className="landing-login">Log in</Link><Link href="/register" className="landing-cta">Get started <ArrowRight size={15}/></Link></div>
    </header>
    <section className="landing-hero">
      <div className="landing-copy">
        <span className="landing-eyebrow"><Sparkles size={14}/> YOUR SALARY, IN CONTROL</span>
        <h1>Make payday<br/><em>work for you.</em></h1>
        <p>Set your money plan once. PaySplit helps organise your income across the people, priorities and goals that matter to you.</p>
        <div className="landing-actions"><Link href="/register" className="landing-cta large">Create your free account <ArrowRight size={17}/></Link><Link href="/login" className="landing-secondary">I already have an account</Link></div>
        <div className="landing-proof"><span><CheckCircle2 size={15}/> Plan every naira</span><span><CheckCircle2 size={15}/> Track every allocation</span></div>
      </div>
      <div className="landing-visual" aria-label="Illustration of a salary allocation dashboard">
        <div className="preview-window"><div className="preview-top"><span/><span/><span/><b>PAYDAY OVERVIEW</b></div><small>YOUR AVAILABLE BALANCE</small><strong>₦850,000</strong><div className="preview-line"><i/></div><div className="preview-split"><div><span className="preview-dot blue"/>Savings <b>₦300,000</b></div><div><span className="preview-dot green"/>Bills <b>₦200,000</b></div><div><span className="preview-dot orange"/>Spending <b>₦350,000</b></div></div><div className="preview-note"><ShieldCheck size={17}/> <span><b>Your plan, clearly organised</b><small>Illustrative example · Not a live account</small></span></div></div>
        <div className="landing-float"><ArrowDownToLine size={17}/><span><b>Income received</b><small>Ready to allocate</small></span></div>
      </div>
    </section>
    <section className="landing-how" id="how-it-works"><span className="landing-eyebrow">A SIMPLE WAY TO START</span><h2>Make every payday intentional.</h2><div className="landing-steps"><article><b>01</b><h3>Set your destinations</h3><p>Create savings wallets and add the beneficiaries you want to support.</p></article><article><b>02</b><h3>Choose your split rules</h3><p>Decide how much should go to each destination using fixed amounts or percentages.</p></article><article><b>03</b><h3>Follow the flow</h3><p>Review incoming deposits, allocation records and payout activity in one place.</p></article></div></section>
    <section className="landing-features" id="features"><div><span className="landing-eyebrow">BUILT AROUND YOUR LIFE</span><h2>A little more structure.<br/><em>A lot more clarity.</em></h2><p>Keep your income plan understandable and adjust it as your priorities change.</p></div><div className="landing-feature-list">{features.map(({icon:Icon,title,text})=><article key={title}><span><Icon size={19}/></span><div><h3>{title}</h3><p>{text}</p></div></article>)}</div></section>
    <section className="landing-bottom"><h2>Give every payday a plan.</h2><p>Start building an income plan that reflects what matters to you.</p><Link href="/register" className="landing-cta large">Get started <ArrowRight size={17}/></Link><small>Sandbox environment · No real money movement</small></section>
    <footer className="landing-footer"><Link className="landing-brand" href="/"><span className="landing-mark">P</span>PaySplit</Link><span>Plan your money. Make payday count.</span><span>© {new Date().getFullYear()} PaySplit</span></footer>

  </main>;
}
