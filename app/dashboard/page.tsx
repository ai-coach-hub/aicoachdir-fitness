import {trialFor} from "@/lib/coachTrial";
import {memberUsageDisplay} from "@/lib/memberUsageDisplay";
import {pendingCount} from "@/lib/deletionRequests";
import DailyPlan from "@/components/DailyPlan";
import StartPlan,{type Plan} from "./StartPlan";
import {isDirectoryOwner} from "@/lib/ownerAccess";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import {careerLive} from "@/lib/careerCoachAccess";
import Image from "next/image";
import Link from "next/link";
import {currentUser} from "@clerk/nextjs/server";
import {redirect} from "next/navigation";
import {memberHasFitnessAccess} from "@/lib/fitnessMembershipDb";
import {lifeTester} from "@/lib/lifeCoachAccess";
import styles from "./dashboard.module.css";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await currentUser();
  if (!user) redirect("/fitness/login");
  const primary = user.emailAddresses.find(item => item.id === user.primaryEmailAddressId);
  if (!primary || primary.verification?.status !== "verified") {
    return <main className="signup-shell"><h1>Verify your membership email</h1><Link href="/fitness/login">Member Login</Link></main>;
  }
  const email = primary.emailAddress.trim().toLowerCase();
  let allowed = false;
  try { allowed = await memberHasFitnessAccess(email, user.id); }
  catch {
    return <main className="signup-shell"><h1>Membership check unavailable</h1><p>Your existing membership and saved work are unchanged.</p><Link href="/dashboard">Try again</Link></main>;
  }
  if (!allowed) redirect("/fitness/login");
  const trial=await trialFor(email,user.id).catch(()=>null);
  const meter=trial?.active?await memberUsageDisplay(email):null;
  const careerAvailable=careerLive();
  let lifeAvailable = false;
  const lifeCheck=lifeTester().then(id=>id===user.id).catch(()=>false);
  let profile:{initial:Plan|null;fresh:boolean}|null=null;
  if(process.env.VERCEL_ENV==="production"){
    try{
      const sql=membershipDb();
      const [row]=await sql`SELECT m.created_at>now()-interval '48 hours' AS fresh,o.focus,o.goal,o.pace
        FROM public.coach_tool_members m LEFT JOIN coach_onboarding o ON o.member_id=m.clerk_user_id
        WHERE m.clerk_user_id=${user.id} AND m.email=${email} AND m.access_active LIMIT 1`;
      if(row)profile={fresh:!!row.fresh,initial:row.focus?{focus:row.focus,goal:row.goal,pace:row.pace}:null};
    }catch{ /* Keep existing member tools available if onboarding is down. */ }
  }
  lifeAvailable=await lifeCheck;
  return <main className={styles.shell}>
    <header className={styles.nav}><Link href="/dashboard" className={styles.brand}>AI Coach Directory</Link><nav aria-label="Member navigation"><a href="#coaches">Coaches</a><a href="#tools">Saved</a><Link href="/manage-subscription">Account</Link></nav></header>
    <section className={styles.hero}>
      <h1>Welcome back{user.firstName ? ", " + user.firstName : ""}.</h1>
      {trial?.active?<div>
        <p><strong>{trial.welcome?"Welcome Back Trial":"Free week"}</strong> · {meter?.kind==="shared" && meter.limit===30 ? meter.remaining+" of 30 messages left" : "30 messages shared across four coaches"}</p>
        <p>Ends {new Date(trial.end).toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"})} CT. No automatic charge.</p>
        {meter?.kind==="shared" && !meter.remaining && <p>Keep using saved tools until your trial ends, or subscribe for more messages.</p>}
        <Link href="/fitness/signup?paid=1" className={styles.reminder}>See paid plans</Link>
      </div>:<p>What will you work on today?</p>}
      <a href="/saved-tools.html" className={styles.reminder} style={{marginRight:10,marginBottom:8}}>Offline tools</a>
      <Link href="/progress" className={styles.reminder} style={{marginRight:10,marginBottom:8}}><SymbolIcon d="M4 20V12M12 20V4M20 20V8"/>My Progress</Link>
      <Link href="/reminders" className={styles.reminder}><SymbolIcon d="M4 17h16l-2-3V9a6 6 0 0 0-12 0v5ZM10 21h4"/>Coach Reminders</Link>
    </section>
    <DailyPlan key={"daily-"+user.id}/>
    {profile&&<StartPlan key={user.id} {...profile} life={lifeAvailable} career={careerAvailable}/>}
    {isDirectoryOwner(user)&&<a href="/admin" style={{display:"inline-block",padding:"14px 12px",color:"#dcbaff",fontWeight:700}}>Owner analytics →</a>}
    {isDirectoryOwner(user)&&<a href="/admin/deletions" style={{display:"inline-block",padding:14,color:"#ffd1de"}}>Deletion requests · {await pendingCount() ?? "Check queue"}</a>}
    <section aria-label="Quick access to your coaching" id="tools" className={styles.section}>
      <h2><span className={styles.quickTitle}>Your Tools</span><span className={styles.savedTitle}>Saved tools</span></h2>
      <div className={styles.tools}>
        <Link href="/fitness/chat?view=workouts"><SymbolIcon d="M2 10v4m3-7v10m3-8v6m0-3h8m0-3v6m3-8v10m3-7v4"/><strong>My Workouts</strong><span>Training plans and tracking</span></Link>
        <a href="/budgeting/launch?destination=tracker"><SymbolIcon d="M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15V8m0 4h-5v4h5"/><strong>My Budget</strong><span>Monthly spending</span></a>
        {lifeAvailable && <Link href="/life?goals=1"><SymbolIcon d="M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9m-4 0v4h4"/><strong>My Goals</strong><span>Habits and progress</span></Link>}
        {careerAvailable && <Link href="/career#plan"><SymbolIcon d="M3 8h18v12H3Zm5 0V4h8v4M3 13h18m-10-1v3h2v-3"/><strong>My Career Plan</strong><span>Goals and action steps</span></Link>}
      </div>
    </section>
    <section id="coaches" className={styles.section}><h2>Your Coaches</h2><div className={styles.cards}>
      <article className={styles.card}><Image src="/images/ai-coaching-for-fitness.jpg" alt="Fitness coaching" width={800} height={500}/><div><h3>Fitness Coach</h3><p>Build momentum with training that fits your life.</p><div className={styles.cardActions}><Link href="/fitness/chat">Open Fitness Coach</Link><Link href="/fitness/chat?view=workouts" className={styles.toolAction}>My Workouts</Link></div></div></article>
      <article className={styles.card}><Image src="/images/ai-coaching-for-budgeting.avif" alt="Budgeting coaching" width={800} height={500}/><div><h3>Budgeting Coach</h3><p>Plan your money and reach your financial goals.</p><div className={styles.cardActions}><a href="/budgeting/launch?destination=coach">Open Budgeting Coach</a><a href="/budgeting/launch?destination=tracker" className={styles.toolAction}>My Budget</a></div></div></article>
      <article className={styles.card}><Image src="/images/ai-coaching-for-life.jpg" alt="Life coaching" width={800} height={500}/><div><h3>Life Coach</h3><p>Find clarity, build habits, and move forward.</p>{lifeAvailable ? <div className={styles.cardActions}><Link href="/life">Open Life Coach</Link><Link href="/life#tools" className={styles.toolAction}>Habits & plans</Link></div> : <span className={styles.pending}>Life Coach isn't available for this account right now.</span>}</div></article>
      {careerAvailable && <article className={styles.card}><Image src="/images/ai-coaching-for-career.jpg" alt="Career coaching" width={800} height={500}/><div><h3>Career Coach</h3><p>Prepare for interviews, improve your resume and plan your next move.</p><div className={styles.cardActions}><Link href="/career">Open Career Coach</Link><Link href="/career#tools" className={styles.toolAction}>Job search & practice</Link><Link href="/career#plan" className={styles.toolAction}>My Career Plan</Link></div></div></article>}
    </div></section>
    <footer className={styles.footer}><Link href="/manage-subscription">Manage Membership</Link></footer>
  </main>;
}

function SymbolIcon({d}:{d:string}){
  return <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true"><path d={d}/></svg>;
}

export const metadata = { robots: { index: false, follow: true } };
