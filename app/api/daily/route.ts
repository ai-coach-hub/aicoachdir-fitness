import {currentUser} from "@clerk/nextjs/server";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import {careerLive} from "@/lib/careerCoachAccess";
import {lifeTester} from "@/lib/lifeCoachAccess";
import {dateInZone,monday,shift} from "@/lib/progress";
import {review} from "@/lib/coachTools";
import {keys,validate,validLink,reviews,budgetFocus,lifePattern,type Card,type Coach,type Saved,type Check} from "@/lib/daily";

export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const fail=(status:number)=>reply({ok:false},status);
async function member(req:Request){
 if(process.env.VERCEL_ENV!=="production")return null;
 const u=await currentUser(),primary=u?.emailAddresses.find(e=>e.id===u.primaryEmailAddressId);
 if(!u||primary?.verification?.status!=="verified")return null;
 const expected=req.headers.get("x-daily-member");
 if(expected&&expected!==u.id)return null;
 const sql=membershipDb(),id=u.id,email=primary.emailAddress.trim().toLowerCase();
 const [active]=await sql`SELECT 1 FROM public.coach_tool_members WHERE email=${email} AND clerk_user_id=${id} AND access_active
  AND current_setting('neon.branch_id',true)='br-sparkling-glitter-aucpz59d'`;
 if(!active)return null;
 const zone=req.headers.get("x-progress-zone")||"UTC";
 if(zone.length>80||!/^[A-Za-z0-9_+\/-]+$/.test(zone))return null;
 const today=dateInZone(zone),life=await lifeTester().catch(()=>null)===id,career=careerLive();
 return {sql,id,email,zone,today,life,career,allowed:keys.filter(c=>c==="career"?career:c==="life"?life:true)};
}
export async function POST(req:Request){
 if(req.headers.get("origin")!=="https://www.aicoachdir.com"||!req.headers.get("content-type")?.startsWith("application/json"))return fail(403);
 try{
  const ctx=await member(req);if(!ctx)return fail(403);
  const {sql,id,allowed,today}=ctx,raw=await req.text();
  if(raw.length>3000)return fail(413);
  const {coach,slot,version,details,remove=false}=JSON.parse(raw);
  if(!allowed.includes(coach)||!Number.isSafeInteger(version)||version<0||typeof remove!=="boolean")return fail(400);
  if(slot==="link"){
   if(!remove&&!validLink(coach,allowed,details))return fail(400);
   const link=remove?{}:{event:details.event,to:details.to,expires:Date.now()+7*86400000};
   const updated=await sql`UPDATE public.coach_personal
    SET details=CASE WHEN ${remove} THEN details - 'link' ELSE jsonb_set(details,'{link}',${JSON.stringify(link)}::jsonb) END,
     version=version+1,updated_at=now()
    WHERE member_id=${id} AND coach=${coach} AND slot='profile' AND version=${version} AND details ? 'focus' RETURNING version`;
   return updated.length?reply({ok:true}):fail(409);
  }
  if(slot==="visibility"){
   if(remove||typeof details?.hidden!=="boolean")return fail(400);
   // A visibility-only row has no coaching fields and never opts a member into AI context.
   if(details.hidden&&version===0){
    const inserted=await sql`INSERT INTO public.coach_personal(member_id,coach,slot,details)
     VALUES(${id},${coach},'profile','{"hidden":true}'::jsonb)
     ON CONFLICT DO NOTHING RETURNING version`;
    return inserted.length?reply({ok:true}):fail(409);
   }
   const changed=await sql`UPDATE public.coach_personal
    SET details=CASE WHEN ${details.hidden} THEN details || '{"hidden":true}'::jsonb ELSE details - 'hidden' END,
        version=version+1,updated_at=now()
    WHERE member_id=${id} AND coach=${coach} AND slot='profile' AND version=${version} RETURNING version`;
   return changed.length?reply({ok:true}):fail(409);
  }
  if(slot!=="profile"&&slot!==today)return fail(409);
  if(remove){
   const rows=await sql`DELETE FROM public.coach_personal WHERE member_id=${id} AND coach=${coach} AND slot=${slot} AND version=${version} RETURNING version`;
   return rows.length?reply({ok:true}):fail(409);
  }
  if(!validate(coach,slot==="profile",details))return fail(400);
  const rows=version===0?
   await sql`INSERT INTO public.coach_personal(member_id,coach,slot,details) VALUES(${id},${coach},${slot},${JSON.stringify(details)}::jsonb)
    ON CONFLICT DO NOTHING RETURNING version`:
   await sql`UPDATE public.coach_personal SET details=${JSON.stringify(details)}::jsonb ||
      CASE WHEN slot='profile' AND details ? 'link' THEN jsonb_build_object('link',details->'link') ELSE '{}'::jsonb END,version=version+1,updated_at=now()
    WHERE member_id=${id} AND coach=${coach} AND slot=${slot} AND version=${version} RETURNING version`;
  return rows.length?reply({ok:true}):fail(409);
 }catch{return fail(503)}
}
const paths:Record<Coach,string>={fitness:"/fitness/chat?view=workouts",budget:"/budgeting/launch?destination=tracker",life:"/life#tools",career:"/career#tools"};
const actions:Record<Coach,string>={fitness:"My Workouts",budget:"My Budget",life:"Habits & plans",career:"Job search & practice"};
export async function GET(req:Request){
 try{
  const ctx=await member(req);if(!ctx)return fail(403);
  const {sql,id,email,today,life,career,zone,allowed}=ctx;
  const week=monday(today),month=today.slice(0,7);
  const [saved,progress,journal,budget,tasks,history]=await Promise.all([
   sql`SELECT coach,slot,version,details,updated_at FROM public.coach_personal WHERE member_id=${id}
     AND (slot IN ('profile','workouts') OR slot BETWEEN ${shift(today,-30)} AND ${today}) ORDER BY slot DESC`,
   sql`SELECT kind,item_key,label,score,created_day::text AS day FROM member_progress WHERE member_id=${id}
     AND (kind='target' OR (${life} AND (kind='habit' OR (kind='check' AND created_day>=${shift(today,-6)}::date))) OR (${career} AND kind='application'))
     ORDER BY changed_day DESC`,
   life||career?sql`SELECT kind,created_day::text AS day,entry_id,
     CASE WHEN kind='practice' THEN payload->>'answer' WHEN kind='interview' THEN payload->>'role'
          WHEN kind='daily' THEN payload->>'next' ELSE NULL END AS detail,
     CASE WHEN kind='interview' THEN payload->>'date' ELSE NULL END AS scheduled
     FROM coach_journal_entries WHERE member_id=${id} AND
     ((${career} AND ((kind='practice' AND created_day>=${shift(today,-13)}::date) OR (kind='interview' AND payload->>'date'>=${today})))
      OR (${life} AND kind='daily' AND created_day>=${month+"-01"}::date)) ORDER BY created_at DESC`:[],
   sql`SELECT budget_json FROM budget_member_months WHERE member_email=${email} AND month_key=${month}`.catch(()=>null),
   career?sql`SELECT title,target_date::text AS due FROM career_plan_items WHERE member_id=${id} AND NOT completed ORDER BY target_date ASC NULLS LAST LIMIT 1`:[],
   sql`SELECT coach,jsonb_agg(jsonb_build_object('slot',slot,'details',jsonb_build_object('done',details->'done','step','chosen'))) AS days
    FROM public.coach_personal WHERE member_id=${id} AND slot BETWEEN ${(Number(today.slice(0,4))-1)+"-01-01"} AND ${today}
     AND details->>'step' IS DISTINCT FROM 'Skip today' AND details->>'tomorrow' IS DISTINCT FROM 'true'
     AND (details->>'done'='true' OR length(details->>'step')>0) GROUP BY coach`.catch(()=>null)
  ]);
  const cards:Card[]=allowed.map(coach=>{
   const own=saved.filter(r=>r.coach===coach);
   const p=own.find(r=>r.slot==="profile");
   const profile=p?.details.focus?{details:p.details,slot:"profile",version:p.version}:undefined;
   const log=own.filter(r=>r.slot.startsWith("20")).map(r=>({details:r.details,version:r.version,slot:r.slot})) as Saved<Check>[];
   const current=log.find(r=>r.slot===today)?.details;
   const card:Card={weekStart:week,coach,hidden:p?.details.hidden===true,visibilityVersion:p?.version||0,profile,log,title:"Choose a small step for today.",action:actions[coach],href:paths[coach],notes:[],stat:""};
   if(history)card.reviews=reviews(today,history.find(x=>x.coach===coach)?.days||[]);
   if(coach==="fitness"){
    const snap=own.find(r=>r.slot==="workouts"),sessions:{at:string,day:string,sets:number,minutes:number,skipped:number}[]=snap?.details.sessions||[];
    const schedule:{day:string,title:string}[]=snap?.details.schedule||[];
    const done=sessions.filter(x=>dateInZone(zone,new Date(x.at))>=week&&dateInZone(zone,new Date(x.at))<=today);
    if(done.length)card.win=done.length+(done.length===1?" workout logged":" workouts logged");
    const target=profile?.details.pace||progress.find(x=>x.kind==="target")?.score||3;
    const scheduled=schedule.find(x=>x.day===today);
    const next=schedule.filter(x=>x.day>today).sort((a,b)=>a.day.localeCompare(b.day))[0];
    if(next)card.upcoming=next.day+" · "+next.title;
    const missed=schedule.find(x=>x.day>=week&&x.day<today&&!sessions.some(y=>y.day===x.day));
    card.stat=snap?done.length+" workouts logged this week · target "+target:"Open My Workouts to refresh your week";
    card.title=current?.recovery==="Pain"?"Pause training and review your limitations before continuing.":current?.recovery==="Sore"||current?.recovery==="Tired"?"Make today a recovery day. Revisit the session when ready.":done.some(x=>dateInZone(zone,new Date(x.at))===today)?"Session logged. Review your recovery before the next one.":scheduled?"Today · "+scheduled.title:done.length>=target?"Weekly target reached. Plan your next recovery day.":missed?"Choose a new day for "+missed.title+" instead of doubling up.":"Review your next session and choose a time.";
    if(snap)card.notes.push("Last synced "+dateInZone(zone,new Date(snap.updated_at))+" · "+done.reduce((n,x)=>n+x.sets,0)+" logged sets this week. Based on up to 15 recent sessions.");
    if(done.length>=2&&done.slice(0,2).every(x=>x.skipped===0)&&current?.recovery==="Ready")card.notes.push("You completed the last two sessions without skipping exercises. Review technique and effort with your coach before increasing the workload.");
   }
   if(coach==="budget"){
    if(budget?.[0]){
     try{
      const monthData=budget[0].budget_json;
      Object.assign(card,budgetFocus(monthData,today));
      const count=monthData.expenses.filter((x:{date?:string})=>x.date&&x.date>=week&&x.date<=today).length;
      if(count)card.win=count+(count===1?" expense recorded":" expenses recorded");
     }
     catch{card.title="Open My Budget to check the latest totals."}
    }
    else card.title=budget?"Set up this month’s budget or copy your last plan.":"Open My Budget to refresh your totals.";
   }
   if(coach==="life"){
    const habits=progress.filter(r=>r.kind==="habit"),checks=progress.filter(r=>r.kind==="check");
    const completedHabits=checks.filter(c=>c.day>=week&&c.day<=today).length;
    if(completedHabits)card.win=completedHabits+(completedHabits===1?" habit check-in":" habit check-ins");
    const open=habits.filter(h=>!checks.some(c=>c.item_key===h.item_key+":"+today));
    const daily=journal.filter(r=>r.kind==="daily"),pattern=lifePattern(log);
    const recent=log.filter(x=>x.slot.startsWith(month));
    const prior=log.find(x=>x.slot===shift(today,-1))?.details.evening||daily.find(r=>r.day===shift(today,-1))?.detail;
    card.stat=(habits.length-open.length)+" of "+habits.length+" habits today · "+daily.length+" reflections this month";
    if(prior)card.upcoming="From yesterday · "+String(prior).slice(0,160);
    const focus=open[0]?.label||p?.details.goal||"your priority";
    card.title=current?.energy==="Low"?"Choose a two-minute version of "+focus+".":prior?"An option from yesterday · "+prior:open.length?"After a routine you already do, start "+focus+".":habits.length?"Habits complete. Capture one thing that helped.":"Pick one habit and pair it with a daily routine.";
    if(pattern)card.notes.push(pattern);
    if(recent.length)card.notes.push("Month to date · "+recent.filter(x=>x.details.done).length+" priorities completed across "+recent.length+" check-in days. Low energy reported "+recent.filter(x=>x.details.energy==="Low").length+" times.");
    if(open.length&&checks.filter(c=>c.item_key.startsWith(open[0].item_key+":")).length<2&&open[0].day<=shift(today,-6))card.notes.push("Try a smaller version for three days, then review how often you followed through.");
   }
   if(coach==="career"){
    const jobs=progress.filter(r=>r.kind==="application"&&r.score<4);
    const upcoming=journal.filter(x=>x.kind==="interview").sort((a,b)=>a.scheduled.localeCompare(b.scheduled))[0];
    const answers=journal.filter(x=>x.kind==="practice");
    const practiced=answers.filter(x=>x.day>=week&&x.day<=today).length;
    if(practiced)card.win=practiced+(practiced===1?" practice answer":" practice answers");
    const role=jobs.find(j=>j.score===2)||jobs[0];
    card.stat=jobs.length+" active roles · "+answers.filter(x=>x.day>=week).length+" practice answers this week";
    card.title=upcoming?"Prepare for "+upcoming.detail+" · "+upcoming.scheduled:tasks.length?"Next milestone · "+String(tasks[0].title).slice(0,140):role?["Tailor your résumé for ","Prepare a follow-up for ","Practice a specific example for ","Compare the full offer for "][role.score]+role.label:"Choose a target role and add the job description.";
    if(upcoming)card.upcoming=(upcoming.scheduled===shift(today,1)?"Tomorrow":upcoming.scheduled)+" · "+upcoming.detail;
    else if(tasks[0]?.due)card.upcoming=tasks[0].due+" · "+tasks[0].title;
    if(upcoming)card.notes.push(upcoming.scheduled===today?"Today · rehearse your opening and two questions for the interviewer.":"Prepare one example that connects your experience to this role.");
    if(answers.length){
     const tips=answers.slice(0,3).map(a=>review(a.detail).tips);
     const common=tips.flat().find(t=>tips.filter(list=>list.includes(t)).length>=2);
     card.notes.push(common?"Practice focus · "+common:tips[0][0]||"Your latest answer includes all four structure cues. Ask for feedback on relevance and evidence.");
    }
   }
   if(profile&&profile.details.support!=="On my own"){
    const completed=log.filter(x=>x.slot>=week&&x.details.done).length;
    card.notes.push(completed+" of "+profile.details.pace+" priority days completed this week.");
    if(completed===0&&log.filter(x=>x.slot>=week&&x.details.barrier!=="None").length>=2)card.notes.push("A shorter step may fit better. Edit today’s priority or revise your weekly target.");
   }
   return card;
  });
  return reply({cards,today,now:Date.now()});
 }catch{return fail(503)}
}
