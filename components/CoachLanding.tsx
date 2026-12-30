import { freeTools } from "@/lib/freeTools";
import { guides } from "@/lib/publicGuides";
import { trialsEnabled } from "@/lib/coachTrial";
import { SITE_ORIGIN } from "@/lib/siteUrl";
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
  const trial = trialsEnabled();
  return <main className="site-shell">
    <SiteHeader />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "WebPage", name: info.title,
      description: info.description, url: SITE_ORIGIN + "/" + info.slug,
      image: SITE_ORIGIN + info.image
    }).replace(/</g, "\\u003c") }} />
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
      <p>{trial ? "New members can try all four coaches free for 7 days with 30 shared messages and no credit card." : "AI Coach Directory offers one membership for available coaches."} Review current plans and membership terms on our website before subscribing.</p>
      <div className="cta-row"><Link href={trial ? "/trial" : "/fitness/signup"} className="primary-button">{trial ? "Start my free week" : "Get Started"}</Link><Link href="/" className="secondary-button">Explore Membership</Link></div>
      <nav aria-label="Related guides" className="footer-links">
        {freeTools.filter(t => t.coach === info.slug).map(t =>
          <Link key={t.slug} prefetch={false} href={"/tools/" + t.slug}>Free {t.title}</Link>)}
        {guides.filter(g => g.coach === info.slug).map(g =>
          <Link key={g.slug} prefetch={false} href={"/guides/" + g.slug}>{g.title}</Link>)}
      </nav>
    </section>
    <footer className="site-footer">
      <div className="footer-links"><Link href="/">Home</Link><Link href="/ai-fitness-coach">Fitness Coach</Link><Link href="/ai-budgeting-coach">Budgeting Coach</Link><Link href="/ai-life-coach">Life Coach</Link><Link href="/ai-career-coach">Career Coach</Link><Link href="/terms">Terms &amp; Conditions</Link></div>
      <p className="trademark-notice">{info.limit} AI guidance may be inaccurate. See <Link href="/terms">Terms &amp; Conditions</Link>.</p>
      <p className="trademark-notice">© 2026 KCB Integrative LLC. All rights reserved.</p>
    </footer>
  </main>;
}
