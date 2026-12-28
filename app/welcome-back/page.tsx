import {SignIn} from "@clerk/nextjs";
import {currentUser} from "@clerk/nextjs/server";
import {redirect} from "next/navigation";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import TermsDocument from "@/components/TermsDocument";
import Agreement from "../trial/Agreement";
import {trialFor} from "@/lib/coachTrial";
import {trialVersion} from "@/lib/trialOffer";
import {welcomeEligible} from "@/lib/welcomeBack";
import {memberHasFitnessAccess} from "@/lib/fitnessMembershipDb";

export const dynamic="force-dynamic";
export const metadata={title:"Welcome Back Trial | AI Coach Directory",robots:{index:false,follow:false}};

async function start(data:FormData){
  "use server";
  const user=await currentUser(),primary=user?.primaryEmailAddress;
  if(!user||primary?.verification?.status!=="verified"||data.get("agree")!=="yes"||
    data.get("version")!==trialVersion)redirect("/welcome-back");
  const email=primary.emailAddress.trim().toLowerCase();
  let ok=false;
  try{
    ok=await memberHasFitnessAccess(email,user.id)||await welcomeEligible(email,user.id,true);
  }catch{redirect("/welcome-back?retry=1")}
  redirect(ok?"/dashboard":"/welcome-back");
}

export default async function WelcomeBack({searchParams}:{searchParams:Promise<{retry?:string}>}){
  const user=await currentUser(),primary=user?.primaryEmailAddress;
  const retry=(await searchParams).retry;
  let eligible=false,active=false,failed=false,used=false;
  if(user&&primary?.verification?.status==="verified"){
    const email=primary.emailAddress.trim().toLowerCase();
    try{
      active=await memberHasFitnessAccess(email,user.id);
      if(!active){
        used=!!(await trialFor(email,user.id))?.welcome;
        if(!used)eligible=await welcomeEligible(email,user.id);
      }
    }catch{failed=true}
  }
  if(active)redirect("/dashboard");
  return <main className="signup-shell"><SiteHeader compact/>
    <section className="login-config-card" style={{padding:"clamp(12px,3vw,36px)"}}>
      <p className="eyebrow">WELCOME BACK TRIAL</p>
      <h1>Welcome back{user?.firstName?", "+user.firstName:""}!</h1>
      <p>Pick up where you left off with your saved workouts, budgets and goals. Try Fitness, Budgeting, Life and Career for 7 days with 30 shared messages. No card required. No automatic charge.</p>
      <p>Available once per account to former paying members at least 60 days after membership ends, with no outstanding payments.</p>
      {!user?<><p>Sign in with your original account to check eligibility.</p>
        <SignIn routing="hash" forceRedirectUrl="/welcome-back" signUpUrl="/trial"/></>:
        primary?.verification?.status!=="verified"?<p>Verify your primary email to continue.</p>:
        failed?<p role="alert">We couldn’t check your billing history. <Link href="/welcome-back">Try again</Link></p>:
        eligible?<>{retry&&<p role="alert">Your trial could not be confirmed. Please try again.</p>}
          <Agreement action={start}><TermsDocument/></Agreement></>:
        <p>{used?"You’ve already used your Welcome Back Trial.":"This account doesn’t currently qualify for the Welcome Back Trial."}</p>}
      <div className="cta-row"><Link href="/fitness/signup?paid=1" className="secondary-button">See paid plans</Link>
        <Link href="/manage-subscription" className="secondary-button">Manage membership</Link></div>
    </section></main>;
}
