import {trialsEnabled} from "@/lib/coachTrial";
import {careerLive} from "@/lib/careerCoachAccess";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import styles from "./home.module.css";

const homepageTitle = "AI Coach Directory | Fitness, Budgeting, Life & Career";
const homepageDescription = trialsEnabled()
  ? "Plan workouts, track spending, build habits and practice interviews. New members get 7 days free with 30 messages across four AI coaches. No credit card required."
  :
  "Explore AI coaches for workouts, monthly budgets, personal goals and interview practice. Compare membership options and see what to ask each coach.";

// Canonical and social URLs resolve against metadataBase in app/layout.tsx.
export const metadata: Metadata = {
  title: homepageTitle,
  description: homepageDescription,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "AI Coach Directory",
    title: homepageTitle,
    description: homepageDescription,
    images: [
      {
        url: "/images/ai-coach-directory-logo.jpg",
        width: 1153,
        height: 1152,
        alt: "AI Coach Directory logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: homepageTitle,
    description: homepageDescription,
    images: ["/images/ai-coach-directory-logo.jpg"],
  },
};

const plan = {
  name: "AI Coach Directory Membership",
  price: "$15",
  cadence: "monthly",
  uses: "400",
};

const upcomingCoaches = [
  {
    name: "AI Coaching for Life",
    tagline: "Find Balance, Purpose, and Happiness.",
    description:
      "A future life-coaching experience centered on mindset, personal growth, reflection, and day-to-day balance.",
    image: "/images/ai-coaching-for-life.jpg",
    alt: "AI Coaching for Life preview artwork",
  },
  {
    name: "AI Coaching for Career",
    tagline: "Achieve Your Professional Goals.",
    description:
      "A future career-coaching experience built to support professional growth, job readiness, and long-term advancement.",
    image: "/images/ai-coaching-for-career.jpg",
    alt: "AI Coaching for Career preview artwork",
  },
];

// Availability depends on production environment switches; never bake the retired Coming Soon state at build time.
export const dynamic = "force-dynamic";
export default function HomePage() {
  const memberLoginUrl = "/fitness/login";
  // This Fitness-only preview showcases the already-launched Life Coach without granting preview access.
  const lifePreviewShowcase = process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "feature/fitness-return-experience-20261108";
  const fourTierSignups = process.env.VERCEL_ENV==="production" && process.env.LIVE_NEW_TIER_SIGNUPS_ENABLED==="true";

  // Release Life Coach to existing members with the same subscription only
  // after both production services and their opening balances are approved.
  const cutover = String(process.env.SHARED_USAGE_CUTOVER_AT || "");
  const stamp = Date.parse(cutover);
  const cutoverReady = Number.isFinite(stamp) && new Date(stamp).toISOString() === cutover;
  const mode=String(process.env.SHARED_USAGE_MIGRATION_MODE||"");
  const rollingLife=mode==="rolling_renewal";
  const openingReady=rollingLife ||
   ((mode===""||mode==="reconciled") &&
    process.env.SHARED_USAGE_OPENING_BALANCES_RECONCILED==="true");
  const lifeAvailable = process.env.VERCEL_ENV === "production" &&
    cutoverReady &&
    process.env.SHARED_USAGE_GATE_ENABLED === "true" &&
    process.env.SHARED_USAGE_PUBLIC_RELEASE_APPROVED === "true" &&
    openingReady &&
    process.env.LIFE_COACH_LIVE_ENABLED === "true" &&
    Boolean(process.env.PICKAXE_LIFE_COACH_DEPLOYMENT_TOKEN?.trim());
  const showCareer=careerLive();
  const lifeVisible = lifeAvailable || lifePreviewShowcase;

  return (
    <main className="site-shell">
      <SiteHeader />

      <section className={`hero-copy-section live-coach-hero ${styles.conversionHero}`}>
        <HomeScreenHelp />
        <p className="eyebrow">PERSONALIZED COACHING · ONE MEMBERSHIP</p>
        <h1>Make progress with a coach built for you. <span>All in one place.</span></h1>
        <p className="lede">
          Build a workout plan, take control of your budget{lifeVisible ? ", and work toward personal goals" : ""}. Pick the coach you need, and return to your saved work from one member dashboard.
        </p>
        {trialsEnabled()&&<p className={styles.heroPlanNote}><strong>7 days free for new members</strong> · 30 messages across all four coaches · No card or automatic charge</p>}
        <div className="cta-row">
          {trialsEnabled()?<Link href="/trial" className="primary-button">Start my free week</Link>:<Link href="/fitness/signup" className="primary-button">Get Started</Link>}
          <Link href={memberLoginUrl} className="secondary-button">Member Login</Link>
        </div>
        <p className={styles.heroPlanNote}>{fourTierSignups ? "Plans from $9/month · 100–600 AI Coach messages/month · Renews monthly until canceled" : "$15/month · One membership · 400 AI Coach messages/month · Automatically renews until canceled"}</p>
      </section>

      {fourTierSignups && <section className={styles.homePricingGrid} aria-label="Monthly subscription plans">
        {[{name:"Starter",price:9,messages:100},{name:"Growth",price:15,messages:200},{name:"Premium",price:25,messages:400},{name:"Elite",price:35,messages:600}].map(plan=><article key={plan.name}>
          <h2>{plan.name}</h2><p><strong>${plan.price}/month</strong></p>
          <p>{plan.messages} AI Coach messages per month across available coaches.</p>
        </article>)}
      </section>}
      <section className="live-coaches-grid" aria-label="Available AI coaches">
        <article className="live-coach-card">
          <div className="live-coach-image-wrap">
            <Image
              src="/images/ai-coaching-for-fitness.jpg"
              alt="AI Coaching for Fitness"
              width={1536}
              height={1024}
              loading="lazy"
              sizes="(max-width: 900px) calc(100vw - 24px), 560px"
              className="live-coach-image"
            />
          </div>
          <div className="live-coach-copy">
            <Link href="/ai-fitness-coach" className={styles.coachInfoLink} aria-label="About ai coaching for fitness">
              <p className="eyebrow">AI COACHING FOR FITNESS</p>
            <h2>Build a stronger fitness routine that works for you.</h2>
            <p>
              Get personalized guidance for workouts, progress, and staying consistent with your goals.
            </p>
            </Link>
            <div className="cta-row">
              <Link href="/fitness/signup?destination=fitness" className="primary-button">Start Fitness Coach</Link>
              <Link href="/fitness/chat?view=workouts" className="secondary-button">My Workouts</Link>
              
            </div>
          </div>
        </article>

        <article className="live-coach-card">
          <div className="live-coach-image-wrap">
            <Image
              src="/images/ai-coaching-for-budgeting.avif"
              alt="AI Coaching for Budgeting"
              width={1536}
              height={1024}
              loading="lazy"
              sizes="(max-width: 900px) calc(100vw - 24px), 560px"
              className="live-coach-image"
            />
          </div>
          <div className="live-coach-copy">
            <Link href="/ai-budgeting-coach" className={styles.coachInfoLink} aria-label="About ai coaching for budgeting">
              <p className="eyebrow">AI COACHING FOR BUDGETING</p>
            <h2>Take control of your budget and plan with confidence.</h2>
            <p>
              Get practical guidance for monthly planning, tracking spending, and making informed financial decisions.
            </p>
            </Link>
            <div className="cta-row">
              <Link href="/fitness/signup?destination=budget-coach" className="primary-button">Start Budgeting Coach</Link>
              <Link href="/budgeting/launch?destination=tracker" className="secondary-button">My Budget</Link>
              
            </div>
          </div>
        </article>
        {showCareer && <article className="live-coach-card">
          <div className="live-coach-image-wrap"><Image src="/images/ai-coaching-for-career.jpg" alt="Career coaching" width={1536} height={1024} sizes="(max-width: 900px) calc(100vw - 24px), 560px" className="live-coach-image"/></div>
          <div className="live-coach-copy"><p className="eyebrow">AI COACHING FOR CAREER</p><h2><Link href="/ai-career-coach" className={styles.coachInfoLink}>Get ready for your next interview.</Link></h2><p>Practice questions, refine your resume and save your career goals.</p><div className="cta-row"><Link href="/career" className="primary-button">Start Career Coach</Link></div></div>
        </article>}
        {lifeVisible && (
          <article className="live-coach-card">
            <div className="live-coach-image-wrap">
              <Image
                src="/images/ai-coaching-for-life.jpg"
                alt="AI Coaching for Life"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) calc(100vw - 24px), 560px"
                className="live-coach-image"
              />
            </div>
            <div className="live-coach-copy">
              <Link href="/ai-life-coach" className={styles.coachInfoLink} aria-label="About ai coaching for life">
              <p className="eyebrow">AI COACHING FOR LIFE</p>
              <h2>Build stronger habits, reflect on goals, and move forward.</h2>
              <p>
                Get personalized guidance for daily routines, meaningful goals, and personal growth.
              </p>
            </Link>
              <div className="cta-row">
                {lifeAvailable ? <Link href="/life" className="primary-button">Start Life Coach</Link> : <a href="https://www.aicoachdir.com/fitness/login" className="primary-button">Open Life Coach on live site</a>}
              </div>
            </div>
          </article>
        )}
      </section>

      <section className="feature-grid" id="how-it-works" aria-label="How AI Coach Directory works">
        <article>
          <div className="icon">01</div>
          <h2>Choose your coach</h2>
          <p>Start with the area you want to improve and work with a coach built specifically for that kind of support.</p>
        </article>
        <article>
          <div className="icon">02</div>
          <h2>Use coaching + tools</h2>
          <p>Chat with your coach and use the purpose-built tools that come with that coaching experience.</p>
        </article>
        <article>
          <div className="icon">03</div>
          <h2>Keep moving forward</h2>
          <p>Return for guidance, adjustments, accountability, and practical next steps as your needs change.</p>
        </article>
      </section>

      <section className="coming-soon-section" aria-label="Upcoming AI coaches">
        <div className="coming-soon-grid">
          {upcomingCoaches.filter((coach) => (!lifeVisible || coach.name !== "AI Coaching for Life") && (!showCareer || coach.name !== "AI Coaching for Career")).map((coach) => (
            <article key={coach.name} className="coming-soon-card">
              <div className="coming-soon-status-row">
                <span className="coming-soon-badge">Coming Soon</span>
              </div>
              <div className="coming-soon-image-wrap">
                <Image
                  src={coach.image}
                  alt={coach.alt}
                  width={1536}
                  height={1024}
                  sizes="(max-width: 900px) calc(100vw - 40px), 380px"
                  className="coming-soon-image"
                />
              </div>
              <div className="coming-soon-copy">
                <h3>{coach.name}</h3>
                <p className="coming-soon-tagline">{coach.tagline}</p>
                <p>{coach.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-brand">
          <Image src="/images/ai-coach-directory-logo.jpg" alt="AI Coach Directory" width={58} height={58} sizes="58px" className="footer-logo" />
          <span>KCB Integrative LLC · AI Coach Directory</span>
        </div>
        <HomeScreenHelp />
        <nav className="footer-links" aria-label="Explore AI coaches">
          <Link href="/ai-fitness-coach">AI Fitness Coach</Link>
          <Link href="/ai-budgeting-coach">AI Budgeting Coach</Link>
          <Link href="/ai-life-coach">AI Life Coach</Link>
          <Link href="/ai-career-coach">AI Career Coach</Link>
        </nav>
        <div className="footer-links">
          <Link href={memberLoginUrl}>Member Login</Link>
          <Link href="/privacy">Privacy and Data Notice</Link>
          <Link href="/terms">Terms & Conditions</Link>
          <Link href="/manage-subscription">Manage Subscription</Link>
          <Link href="/delete-account" style={{display:"block",padding:"14px 0",textDecoration:"underline"}}>Delete account</Link>
          <Link href="/contact">Contact Us</Link>
          <Link href="/fitness/signup">New Subscription</Link>
        </div>

        <p className="trademark-notice">
          AI guidance may be inaccurate and is not a substitute for professional advice. See <Link href="/terms">Terms &amp; Conditions</Link>.
        </p>
        <p className="trademark-notice">
          © 2026 KCB Integrative LLC. All rights reserved. Third-party marks belong to their respective owners.
        </p>
      </footer>
    </main>
  );
}

function HomeScreenHelp() {
  return (
    <details className={styles.installHelp}>
      <summary>Add AI Coach to your home screen</summary>
      <p><strong>iPhone or iPad</strong> — Open this page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.</p>
      <p><strong>Android</strong> — Open this page in Chrome. Tap the three-dot menu, then Add to Home screen and Install or Create shortcut.</p>
      <p>Open AI Coach from your home screen and sign in with your existing account. While online, open Offline tools on your dashboard to save an encrypted copy on this device. Unlock it to work offline and sync when reconnected. Chat requires internet.</p>
    </details>
  );
}
