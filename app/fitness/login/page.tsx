import Link from "next/link";
import {welcomeEligible} from "@/lib/welcomeBack";
import {trialFor,trialsEnabled} from "@/lib/coachTrial";
import type { Metadata } from "next";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import {publicTiers,newTierSignupsEnabled} from "@/lib/newTierCatalog";
import {prepaidSignupsEnabled} from "@/lib/prepaidPriceCatalog";
import {parseBillingMonths} from "@/lib/prepaidCommerce.mjs";
import FitnessMemberLoginClient from "@/components/FitnessMemberLoginClient";
import { getFitnessMembership, memberHasFitnessAccess, refreshLinkedMembershipStatus, restoreVerifiedHistoricalBillingForMember } from "@/lib/fitnessMembershipDb";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Member Login | AI Coach Directory",
  description:
    "Sign in to your AI Coach Directory membership and access the coaches included with your plan.",
  robots: {
    index: false,
    follow: true,
  },
};

type LoginPageProps = {
  searchParams: Promise<{ destination?: string | string[];tier?:string;billingMonths?:string }>;
};

function primaryEmail(user: Awaited<ReturnType<typeof currentUser>>) {
  if (!user) return "";
  const primary = user.emailAddresses.find(
    (item) => item.id === user.primaryEmailAddressId,
  );
  return (primary?.emailAddress || user.emailAddresses[0]?.emailAddress || "")
    .trim()
    .toLowerCase();
}

function normalizeDestination(value: string) {
  if (value === "progress" || value === "reminders") return value;
  if (value === "fitness") return "fitness";
  if (value === "manage-subscription") return "manage-subscription";
  if (value === "budget-coach") return "budget-coach";
  if (value === "budget-tracker") return "budget-tracker";
  return "";
}

function destinationPath(destination: string) {
  if (destination === "progress" || destination === "reminders") return "/" + destination;
  if (destination === "budget-coach") return "/budgeting/launch?destination=coach";
  if (destination === "budget-tracker") return "/budgeting/launch?destination=tracker";
  if (destination === "fitness") return "/fitness/chat";
  if (destination === "manage-subscription") return "/manage-subscription";
  return "";
}

export default async function MemberLoginPage({
  searchParams,
}: LoginPageProps) {
  const params = await searchParams;
  const rawDestination = Array.isArray(params.destination)
    ? params.destination[0]
    : params.destination;
  const destination = normalizeDestination(String(rawDestination || ""));
  const user = await currentUser();
  const email = primaryEmail(user);

  let hasAccess = false;
  let accessCheckFailed = false;
  let paymentNeedsAttention = false;
  let canceled=false;

  if (user && email) {
    try {
      const verifiedPrimary = user.emailAddresses.find((item) => item.id === user.primaryEmailAddressId);
      if (verifiedPrimary?.verification?.status === "verified") {
        await restoreVerifiedHistoricalBillingForMember(email, user.id);
      }
      const stored = await getFitnessMembership(email);
      if (stored?.stripe_customer_id && stored?.stripe_subscription_id &&
          stored.access_active === false) {
        await refreshLinkedMembershipStatus(email, { force: true });
      }
      hasAccess = await memberHasFitnessAccess(email, user.id);
      if (!hasAccess) {
        const member = await getFitnessMembership(email);
        canceled=member?.stripe_status==="canceled";
        paymentNeedsAttention = ["past_due", "unpaid", "incomplete", "paused"]
          .includes(String(member?.stripe_status || ""));
      }
    } catch {
      accessCheckFailed = true;
    }
  }

  const trial=user?.primaryEmailAddress?.verification?.status==="verified" && !hasAccess && !accessCheckFailed
    ? await trialFor(email,user.id).catch(()=>null) : null;
  const welcome=canceled && !trial && user?.primaryEmailAddress?.verification?.status==="verified"
    ? await welcomeEligible(email,user.id).catch(()=>null) : false;
  const continuePath = destinationPath(destination);
  if (user && continuePath && (hasAccess || destination === "manage-subscription")) {
    redirect(continuePath);
  }

  if (user && hasAccess && !destination) redirect("/dashboard");

  const chosenTier=publicTiers.find(t=>t.tier===params.tier)?.tier;
  const months=parseBillingMonths(params.billingMonths);
  const checkoutSelection=newTierSignupsEnabled()&&chosenTier&&months!==null&&(months===1||prepaidSignupsEnabled())&&(destination==="fitness"||destination==="budget-coach");
  if(user&&!hasAccess&&!paymentNeedsAttention&&!accessCheckFailed&&checkoutSelection)redirect(`/fitness/subscribe?destination=${destination}&tier=${chosenTier}&billingMonths=${months}`);
  const loginReturnUrl = destination
    ? `/fitness/login?destination=${encodeURIComponent(destination)}${checkoutSelection?`&tier=${chosenTier}&billingMonths=${months}`:""}`
    : "/fitness/login";

  return (
    <main className="signup-shell">
      <SiteHeader compact />

      <section
        className="login-config-card"
        aria-labelledby="member-login-heading"
      >
        <p className="eyebrow">MEMBER LOGIN</p>
        <h1 id="member-login-heading">AI Coach Directory Member Login</h1>
        <p>
          Sign in once to access the coaches included with your membership.
          Choose Fitness, Budgeting, Life, or Career Coach from your member dashboard. Your saved workouts, budgets, and conversations stay with your account.
        </p>

        {welcome?<div className="verification-reminder">
          <strong>Welcome back{user?.firstName?", "+user.firstName:""}!</strong>
          <p>Rediscover all four coaches with 7 days free and 30 shared messages. Your saved work is waiting. No card or automatic charge.</p>
          <Link href="/welcome-back" className="primary-button">Start my free week</Link>
        </div>:welcome===null?<p><Link href="/welcome-back">Retry Welcome Back Trial eligibility check</Link></p>:
          trial&&!trial.active?<p>Your free week has ended. You were not charged. <Link href="/fitness/signup?paid=1">Choose a plan to continue</Link></p>:
          !hasAccess && !paymentNeedsAttention && !canceled && trialsEnabled() && <p><Link href="/trial">New members can try all four coaches free for 7 days</Link></p>}
        {!user&&trialsEnabled()&&<p><Link href="/welcome-back">Former member? Check your Welcome Back Trial eligibility</Link></p>}
        <FitnessMemberLoginClient
          hasAccess={hasAccess}
          paymentNeedsAttention={paymentNeedsAttention}
          accessCheckFailed={accessCheckFailed}
          loginReturnUrl={loginReturnUrl}
        />
      </section>
    </main>
  );
}
