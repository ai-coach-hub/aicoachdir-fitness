import Engagement from "./Engagement";
import {Suspense} from "react";
import {pendingCount} from "@/lib/deletionRequests";
import {currentUser} from "@clerk/nextjs/server";
import {notFound} from "next/navigation";
import {isDirectoryOwner} from "@/lib/ownerAccess";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import {stripeRequest,stripeMode} from "@/lib/stripeServer";
import {summarizeSubscriptions,type Subscription} from "@/lib/businessMetrics";
import Cost from "./Cost";
import s from "./owner.module.css";

export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},title:"Owner analytics"};

async function billing(ids:string[]){
  if(stripeMode()!=="live")return null;
  try{
    const needed=new Set(ids);
    const subscriptions:Subscription[]=[];
    let cursor="";
    for(let page=0;page<10&&needed.size;page++){
      const result=await stripeRequest("/subscriptions?status=all&limit=100"+cursor);
      const batch=result.data as Subscription[];
      for(const sub of batch)if(sub.livemode&&needed.delete(sub.id))subscriptions.push(sub);
      if(!result.has_more||!batch.length)break;
      cursor="&starting_after="+encodeURIComponent(batch[batch.length-1].id);
    }
    return needed.size?null:summarizeSubscriptions(subscriptions,Date.now()/1000);
  }catch{return null}
}

export default async function Owner(){
  if(!isDirectoryOwner(await currentUser()))notFound();
  const sql=membershipDb();
  const [members,[engagement],messages]=await Promise.all([
    sql`SELECT stripe_subscription_id,stripe_status,access_active FROM fitness_memberships`,
    sql`SELECT count(distinct member_key)::int as people,
      count(distinct member_key) filter(where changed_at>=now()-interval '7 days')::int as weekly,
      count(*)::int as total FROM shared_ai_usage_requests
      WHERE status='completed' AND changed_at>=now()-interval '30 days'`,
    sql`SELECT lower(coach) as coach,count(*)::int as total FROM shared_ai_usage_requests
      WHERE status='completed' AND changed_at>=now()-interval '30 days' GROUP BY lower(coach)`
  ]);
  const linked=members.map(m=>m.stripe_subscription_id).filter((id):id is string=>typeof id==="string"&&id.startsWith("sub_"));
  const stats=await billing(linked);
  const counts=["fitness","budgeting","life","career"].map(coach=>({coach,total:messages.filter(m=>m.coach===coach||(coach==="budgeting"&&m.coach==="budget")).reduce((sum,m)=>sum+Number(m.total),0)})).sort((a,b)=>b.total-a.total);
  const active=members.filter(m=>m.access_active).length;
  const legacy=members.filter(m=>m.access_active&&m.stripe_status==="legacy_pickaxe_member").length;
  const localActive=members.filter(m=>m.stripe_status==="active"&&m.stripe_subscription_id).length;
  const localCanceled=members.filter(m=>m.stripe_status==="canceled").length;
  return <main className={s.main}>
    <a href="/dashboard">← Member dashboard</a>
    <header><small>OWNER ONLY · AI COACH DIRECTORY</small><h1>Business overview</h1>
    <a href="/admin/deletions" style={{display:"inline-block",padding:14,color:"#ffd1de"}}>Deletion requests · {await pendingCount() ?? "Check queue"}</a>
    <p>{active} accounts with access, including {legacy} legacy. Updated {new Date().toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"})} CT.</p></header>
    <section><h2>Subscriptions</h2>
      <div className={s.tiles}>
        <div>Active<b>{stats?.active??localActive}</b></div>
        <div>Canceled<b>{stats?.canceled??localCanceled}</b></div>
        <div>Scheduled to end<b>{stats?.ending??"—"}</b></div>
        <div>Gross MRR<b>{stats?.cents==null?"—":(stats.cents/100).toLocaleString("en-US",{style:"currency",currency:"USD"})}</b></div>
      </div>
      <p>30-day retention estimate · {stats?.eligible?Math.round(100*stats.retained/stats.eligible)+"% ("+stats.retained+" of "+stats.eligible+")":"Unavailable"}</p>
      <small>{stats?"Based on currently linked Stripe subscriptions. Gross monthly recurring revenue spreads active USD prices across billing months, before discounts, tax and fees. Retention counts subscriptions spanning the start of the last 30 days that are active now. Replaced subscriptions and previous pauses may be missing.":"Stripe data incomplete. Active and canceled counts use the latest membership records. Revenue and retention are withheld."}</small>
    </section>
    <section><h2>Coaching activity</h2><p>Last 30 days · {engagement.total} completed messages by {engagement.people} members. {engagement.weekly} active in the last 7 days.</p>
      {counts.map(c=><div key={c.coach} className={s.bar}><span>{c.coach}</span><progress aria-label={c.coach} value={c.total} max={Math.max(1,...counts.map(x=>x.total))}/><b>{c.total}</b></div>)}
      <small>Counts completed requests in the shared message meter. Excludes reminders and page views. Test accounts using live features may be included.</small>
    </section>
    <Suspense fallback={<p>Loading return visits…</p>}><Engagement/></Suspense>
    <Cost count={Number(engagement.total)}/>
  </main>
}
