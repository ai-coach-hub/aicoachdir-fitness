import { freeTools } from "@/lib/freeTools";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import styles from "@/components/CoachLanding.module.css";
import { guides } from "@/lib/publicGuides";
import { SITE_ORIGIN } from "@/lib/siteUrl";
import { trialsEnabled } from "@/lib/coachTrial";

const coaches: Record<string, { name: string; limit: string; image: string }> = {
  "ai-fitness-coach": {
    "name": "Fitness Coach",
    "limit": "AI fitness guidance is educational, not medical advice or a substitute for an individualized assessment by a qualified professional.",
    "image": "/images/ai-coaching-for-fitness.jpg"
  },
  "ai-budgeting-coach": {
    "name": "Budgeting Coach",
    "limit": "AI budgeting guidance is educational and is not individualized financial, investment, tax or legal advice.",
    "image": "/images/ai-coaching-for-budgeting.avif"
  },
  "ai-life-coach": {
    "name": "Life Coach",
    "limit": "AI life coaching is not therapy, mental health treatment or crisis support.",
    "image": "/images/ai-coaching-for-life.jpg"
  },
  "ai-career-coach": {
    "name": "Career Coach",
    "limit": "Career coaching cannot guarantee an interview or job offer.",
    "image": "/images/ai-coaching-for-career.jpg"
  }
};

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}

async function lookup(params: Props["params"]) {
  const { slug } = await params;
  const guide = guides.find(g => g.slug === slug);
  if (!guide) notFound();
  return { guide, coach: coaches[guide.coach], url: SITE_ORIGIN + "/guides/" + slug };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { guide, coach, url } = await lookup(params);
  const { title, summary: description } = guide;
  const images = [coach.image];
  return {
    title: title + " | AI Coach Directory", description, alternates: { canonical: url },
    openGraph: { type: guide.article ? "article" : "website", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images }
  };
}

export default async function GuidePage({ params }: Props) {
  const { guide, coach, url } = await lookup(params);
  const trial = trialsEnabled();
  const schema = {
    "@context": "https://schema.org", "@type": guide.article ? "Article" : "WebPage",
    headline: guide.title, name: guide.title, description: guide.summary, url,
    image: SITE_ORIGIN + coach.image,
    author: { "@type": "Organization", name: "AI Coach Directory", url: SITE_ORIGIN }
  };
  return <main className="site-shell">
    <SiteHeader />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <article className={styles.example}>
      <p className="eyebrow"><Link href={"/" + guide.coach}>{coach.name}</Link></p>
      <h1>{guide.title}</h1>
      <p className="lede">{guide.summary}</p>
      {guide.sections.map(([heading, body]) =>
        <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
      <h2>Try this prompt</h2>
      <p>“{guide.prompt}”</p>
      {trial && <p>New members get 7 days free and 30 messages shared across four coaches. No credit card required.</p>}
      <div className="cta-row">
        <Link href={trial ? "/trial" : "/" + guide.coach} className="primary-button">
          {trial ? "Start my free week" : "Explore " + coach.name}
        </Link>
        <Link href="/" className="secondary-button">Compare plans</Link>
      </div>
      <h2>Related guides</h2>
      <ul>{freeTools.filter(t => t.coach === guide.coach).map(t =>
        <li key={t.slug}><Link prefetch={false} href={"/tools/" + t.slug}>Free {t.title}</Link></li>)}
        {guides.filter(g => g.coach === guide.coach && g.slug !== guide.slug).map(g =>
        <li key={g.slug}><Link prefetch={false} href={"/guides/" + g.slug}>{g.title}</Link></li>)}</ul>
    </article>
    <footer className="site-footer">
      <div className="footer-links"><Link href="/">AI Coach Directory</Link><Link href="/terms">Terms &amp; Conditions</Link><Link href="/privacy">Privacy</Link></div>
      <p className="trademark-notice">{coach.limit} AI guidance may be inaccurate.</p>
    </footer>
  </main>;
}
