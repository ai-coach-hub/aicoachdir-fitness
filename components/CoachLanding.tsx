import Image from "next/image";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import styles from "./CoachLanding.module.css";

export type CoachInfo = {
  slug: string; label: string; title: string; description: string;
  image: string; intro: string; cta: string; href: string; tool: string; toolHref: string;
  features: string[][]; guide: [string, string]; example: string; limit: string;
};

export default function CoachLanding({ info }: { info: CoachInfo }) {
  return <main className="site-shell">
    <SiteHeader />
    <section className={styles.hero}>
      <div>
        <p className="eyebrow">{info.label}</p>
        <h1>{info.title}</h1>
        <p className="lede">{info.intro}</p>
        {info.slug === "ai-life-coach" && <p>Life Coach is available to eligible members; sign in to check access.</p>}
        <div className="cta-row">
          <Link href={info.href} className="primary-button">{info.cta}</Link>
          <Link href={info.toolHref} className="secondary-button">{info.tool}</Link>
        </div>
      </div>
      <Image src={info.image} alt={info.label.toLowerCase()} width={1536} height={1024} sizes="(max-width: 800px) 100vw, 50vw" className={styles.image} priority />
    </section>
    <section className="feature-grid" aria-label="How the coach helps">
      {info.features.map(([title, body]) => <article key={title}><h2>{title}</h2><p>{body}</p></article>)}
    </section>
    <section id="practice" className={styles.example}>
      <h2>{info.guide[0]}</h2>
      <p>{info.guide[1]}</p>
      <h2>What can I ask my coach?</h2>
      <p>{info.example}</p>
      <h2>How do I get started?</h2>
      <p>AI Coach Directory offers one membership for available coaches. Review current plans and membership terms on our website before subscribing.</p>
      <div className="cta-row"><Link href="/fitness/signup" className="primary-button">Get Started</Link><Link href="/" className="secondary-button">Explore Membership</Link></div>
    </section>
    <footer className="site-footer">
      <div className="footer-links"><Link href="/">Home</Link><Link href="/ai-fitness-coach">Fitness Coach</Link><Link href="/ai-budgeting-coach">Budgeting Coach</Link><Link href="/ai-life-coach">Life Coach</Link><Link href="/ai-career-coach">Career Coach</Link><Link href="/terms">Terms &amp; Conditions</Link></div>
      <p className="trademark-notice">{info.limit} AI guidance may be inaccurate. See <Link href="/terms">Terms &amp; Conditions</Link>.</p>
      <p className="trademark-notice">© 2026 KCB Integrative LLC. All rights reserved.</p>
    </footer>
  </main>;
}
