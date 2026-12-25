import Link from "next/link";
import {currentUser} from "@clerk/nextjs/server";
import SiteHeader from "@/components/SiteHeader";
import {pendingDeletion} from "@/lib/deletionRequests";
import Confirm from "./Confirm";

export const dynamic="force-dynamic";
export const metadata={title:"Delete account | AI Coach Directory"};
export default async function DeleteAccount(){
  const user=await currentUser();
  const primary=user?.emailAddresses.find(a=>a.id===user.primaryEmailAddressId);
  const verified=user && primary?.verification?.status==="verified";
  const pending=verified && process.env.VERCEL_ENV==="production"
    ? await pendingDeletion(user.id).catch(()=>null):null;
  return <main className="signup-shell"><SiteHeader compact/>
    <section className="login-config-card" style={{lineHeight:1.6,overflowWrap:"anywhere"}}>
      <p className="eyebrow">AI Coach Directory · KCB Integrative LLC</p>
      <h1>Delete your account</h1>
      {verified&&<p>Signed in as <strong>{primary.emailAddress}</strong></p>}
      <p>Deletion permanently removes your login, chats, uploaded files, saved workouts, budgets, goals, career plans and reminders across all four coaches. You won’t be able to recover them.</p>
      <p>We process requests manually. Allow up to 30 days. We’ll email you when deletion is complete. We may retain limited billing, consent or legal records where required by law.</p>
      <h2>Check your subscription</h2>
      <p>Submitting a request does not immediately stop charges. To prevent an upcoming renewal, <Link href="/manage-subscription" style={{textDecoration:"underline"}}>manage or cancel your subscription now</Link>. We’ll check for recurring billing before removing access. Deletion does not issue a refund.</p>
      {!user?<Link className="primary-button" href="/sign-in?redirect_url=%2Fdelete-account">Sign in to request deletion</Link>:
        !verified?<p>Verify your primary email before requesting deletion.</p>:
        pending===null?<p role="alert">We couldn’t check your request. Please try again or contact support.</p>:
        pending?<p role="status">Your request is pending. We’ll email you when deletion is complete.</p>:
        <Confirm account={user.id} address={primary.emailAddress}/>}
      <p>Can’t sign in? <a style={{textDecoration:"underline"}} href="mailto:Ai.coach.hub.domain@gmail.com?subject=Account%20deletion%20help">Get help with account deletion</a>. Never send a password or payment details.</p>
      <Link href="/privacy">Privacy and Data Notice</Link>
    </section>
  </main>
}
