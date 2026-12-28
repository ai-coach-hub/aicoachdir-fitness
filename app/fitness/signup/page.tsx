import {trialsEnabled} from "@/lib/coachTrial";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import TermsDocument from "@/components/TermsDocument";
import TermsGate from "@/components/TermsGate";
import {newTierSignupsEnabled,publicTiers} from "@/lib/newTierCatalog";
import {prepaidSignupsEnabled} from "@/lib/prepaidPriceCatalog";
import {parseBillingMonths} from "@/lib/prepaidCommerce.mjs";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  alternates: { canonical: "/fitness/signup" },
  robots: {
    index: false,
    follow: false,
  },
};

type SignupPageProps = {
  searchParams: Promise<{ destination?: string | string[]; paid?:string; tier?:string; billingMonths?:string }>;
};

export default async function FitnessSignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const rawDestination = Array.isArray(params.destination)
    ? params.destination[0]
    : params.destination;
  const destination = rawDestination === "budget-coach" ? "budget-coach" : "fitness";
  const destinationQuery = `?destination=${destination}`;
  const initialTier=publicTiers.find(t=>t.tier===params.tier)?.tier||"growth";
  const initialMonths=parseBillingMonths(params.billingMonths)||1;
  return (
    <main className="signup-shell">
      <SiteHeader compact />

      <section className="signup-brand-intro">
        <Image src="/images/ai-coach-directory-logo.jpg" alt="AI Coach Directory" width={92} height={92} className="signup-brand-logo" />
        <div>
          <p className="eyebrow">AI COACH DIRECTORY</p>
          <p className="signup-brand-copy">One account for your AI coaching membership.</p>
        </div>
        <Link href="/" className="back-link">← Back to AI Coach Directory</Link>
      </section>

      {trialsEnabled()&&!params.paid&&!params.tier&&<section className="returning-member-callout">
        <div><h2>New here? Try all four coaches free.</h2><p>7 days · 30 shared messages · No credit card or automatic billing</p></div>
        <Link href="/trial" className="primary-button">Start my free week</Link>
      </section>}
      <section className="returning-member-callout" aria-label="Returning member login">
        <div>
          <p className="eyebrow compact-eyebrow">ALREADY SUBSCRIBED?</p>
          <h2>Already a member? Sign in.</h2>
          <p>Keep using your coaches and saved tools without signing up again.</p>
        </div>
        <Link href={`/fitness/login${destinationQuery}`} className="secondary-button returning-login-button">Member Login</Link>
      </section>

      <TermsGate destination={destination} tierSignupsEnabled={newTierSignupsEnabled()} prepaidEnabled={prepaidSignupsEnabled()} initialTier={initialTier} initialMonths={initialMonths}>
        <TermsDocument />
      </TermsGate>

      <footer className="site-footer signup-footer">
        <div className="footer-brand">
          <Image src="/images/ai-coach-directory-logo.jpg" alt="AI Coach Directory" width={58} height={58} className="footer-logo" />
          <span>KCB Integrative LLC · AI Coach Directory</span>
        </div>
        <div className="footer-links">
          <Link href={`/fitness/login${destinationQuery}`}>Member Login</Link>
          <Link href="/privacy">Privacy and Data Notice</Link>
          <Link href="/terms">Open full Terms page</Link>
        </div>

        <p className="trademark-notice">
          © 2026 KCB Integrative LLC. All rights reserved. Third-party marks belong to their respective owners.
        </p>
      </footer>
    </main>
  );
}
