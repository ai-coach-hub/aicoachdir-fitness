import {SignUp,SignIn} from "@clerk/nextjs";
import {currentUser} from "@clerk/nextjs/server";
import {redirect} from "next/navigation";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import TermsDocument from "@/components/TermsDocument";
import {memberHasFitnessAccess} from "@/lib/fitnessMembershipDb";
import {trialFor,trialsEnabled,enrollTrial} from "@/lib/coachTrial";
import {trialVersion} from "@/lib/trialOffer";
import Agreement from "./Agreement";

export const dynamic="force-dynamic";
export const metadata={title:"Try all four coaches free for 7 days",robots:{index:false,follow:false}};

async function start(data:FormData){
  "use server";
  const user=await currentUser();
  const primary=user?.primaryEmailAddress;
  if(!user||primary?.verification?.status!=="verified"||data.get("agree")!=="yes"||
     data.get("version")!==trialVersion||!trialsEnabled())redirect("/trial");
  const email=primary.emailAddress.trim().toLowerCase();
  let allowed=false;
  try{
    allowed=await memberHasFitnessAccess(email,user.id) ||
      await enrollTrial(email,user.id,user.createdAt);
  }catch{redirect("/trial?retry=1")}
  redirect(allowed?"/dashboard":"/trial?ineligible=1");
}

export default async function Trial({searchParams}:{searchParams:Promise<{login?:string;retry?:string;ineligible?:string}>}){
  const params=await searchParams;
  const user=await currentUser();
  const primary=user?.primaryEmailAddress;
  const trial=primary?.verification?.status==="verified"?
    await trialFor(primary.emailAddress.trim().toLowerCase(),user?.id):null;
  if(trial?.active)redirect("/dashboard");
  if(trial?.welcome)redirect("/welcome-back");
  return <main className="signup-shell">
    <SiteHeader compact/>
    <section className="login-config-card" style={{padding:"clamp(12px,3vw,36px)"}}>
      <p className="eyebrow">NEW MEMBERS · NO CREDIT CARD REQUIRED</p>
      <h1>{trial?"Your free week has ended":"Try all four coaches free for 7 days"}</h1>
      {trial?<p>Choose a membership to continue with your saved work. You haven’t been charged for the trial.</p>:
        <p>Share 30 messages across Fitness, Budgeting, Life and Career. Plan workouts, track spending, build habits and practice interviews. My Tools stays available all week, even after your last message. No automatic billing.</p>}
      {!trialsEnabled()?<p>Free trials are currently unavailable.</p>:trial?null:
        !user?<div style={{display:"grid",justifyItems:"center",margin:"24px auto"}}>
          {params.login?<SignIn routing="hash" signUpUrl="/trial" forceRedirectUrl="/trial"/>:
          <SignUp routing="hash" signInUrl="/trial?login=1" forceRedirectUrl="/trial"/>}
        </div>:primary?.verification?.status!=="verified"?<p>Verify your primary email to continue.</p>:
        params.ineligible?<p>This offer is for new accounts. <Link href="/fitness/login">Sign in to your existing account</Link>.</p>:
        <>{params.retry&&<p role="alert">We couldn’t verify eligibility. Please try again.</p>}
          <Agreement action={start}><TermsDocument/></Agreement></>}
      <div className="cta-row"><Link href="/fitness/signup?paid=1" className="secondary-button">View paid plans</Link>
        <Link href="/fitness/login" className="secondary-button">Member login</Link></div>
    </section>
  </main>;
}
