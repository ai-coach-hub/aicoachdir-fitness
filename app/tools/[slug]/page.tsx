import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { freeTools } from "@/lib/freeTools";
import { trialsEnabled } from "@/lib/coachTrial";
import { SITE_ORIGIN } from "@/lib/siteUrl";
import Tools from "./Tools";
import styles from "./tools.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return freeTools.map(({ slug }) => ({ slug }));
}
async function lookup(params: Props["params"]) {
  const { slug } = await params;
  const tool = freeTools.find(t => t.slug === slug);
  if (!tool) notFound();
  return tool;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, slug, description } = await lookup(params);
  const url = SITE_ORIGIN + "/tools/" + slug;
  return {
    title: "Free " + title + " | AI Coach Directory", description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
  };
}
export default async function Page({ params }: Props) {
  const tool = await lookup(params);
  const trial = trialsEnabled();
  const name = tool.coach.split("-")[1];
  const coach = name[0].toUpperCase() + name.slice(1) + " Coach";
  return <main className="site-shell">
    <SiteHeader />
    <section className={styles.wrap}>
      <p className="eyebrow">Free tool · No sign-in required</p>
      <h1>{tool.title}</h1>
      <p className="lede">{tool.description}</p>
      <div className={styles.panel}><Tools slug={tool.slug} /></div>
      <h2>Explore {coach}</h2>
      {trial && <p>New members can try all four coaches free for 7 days with 30 shared messages. No card required.</p>}
      <div className="cta-row">
        {trial && <Link prefetch={false} href="/trial" className="primary-button">Start my free week</Link>}
        <Link href={"/" + tool.coach} className="secondary-button">{coach}</Link>
      </div>
    </section>
    <footer className="site-footer">
      <div className="footer-links"><Link href="/">Home</Link>
        {freeTools.filter(t => t.slug !== tool.slug).map(t =>
          <Link key={t.slug} prefetch={false} href={"/tools/" + t.slug}>{t.title}</Link>)}
        <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link>
      </div>
    </footer>
  </main>;
}
