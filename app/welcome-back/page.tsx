import {SignIn,SignUp} from "@clerk/nextjs";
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
export const metadata={title:"Member invitation | AI Coach Directory",robots:{index:false,follow:false}};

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

export default async function WelcomeBack({searchParams}:{searchParams:Promise<{retry?:string;register?:string}>}){
  const user=await currentUser(),primary=user?.primaryEmailAddress;
  const {retry,register}=await searchParams;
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
      <h1>{eligible?"Welcome back"+(user?.firstName?", "+user.firstName:"")+"!":"Member invitation"}</h1>
      {eligible&&<>
        <p>Thank you for being one of our first members. You helped us get AI Coach Directory off the ground, and we’d love to show you what’s new.</p>
        <p>Enjoy 7 days on us with 30 messages shared across Fitness, Budgeting, Life and Career. Pick up where you left off with your saved workouts, budgets and goals.</p>
        <p>This one-time invitation is yours to use. No card required and no automatic charge.</p>
      </>}
      {!user?<><p>Use the email you used for your original membership. If you only used Pickaxe, create a website login with that same email.</p>
        {register?<SignUp routing="hash" forceRedirectUrl="/welcome-back" signInUrl="/welcome-back"/>:
          <SignIn routing="hash" forceRedirectUrl="/welcome-back" signUpUrl="/welcome-back?register=1"/>}</>:
        primary?.verification?.status!=="verified"?<p>Verify your primary email to continue.</p>:
        failed?<p role="alert">We couldn’t check your billing history. <Link href="/welcome-back">Try again</Link></p>:
        eligible?<>{retry&&<p role="alert">Your trial could not be confirmed. Please try again.</p>}
          <Agreement action={start}><TermsDocument/></Agreement></>:
        <p>{used?"You’ve already used your Welcome Back Trial.":"This invitation is reserved for a small group of early supporters. It isn’t available for this account."}</p>}
      <div className="cta-row"><Link href="/fitness/signup?paid=1" className="secondary-button">See paid plans</Link>
        <Link href="/manage-subscription" className="secondary-button">Manage membership</Link></div>
    </section></main>;
}
