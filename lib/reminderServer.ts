import {send} from "@vercel/queue";
import webpush from "web-push";
import {membershipDb} from "./fitnessMembershipDb";
import {coaches, type Coach, validEndpoint} from "./reminderRules";
export type Event = {revision:string;coach:Coach;due:number;day:string};
export function configured(){
  return process.env.VERCEL_ENV==="production" && !!process.env.REMINDER_PUBLIC_KEY && !!process.env.REMINDER_PRIVATE_KEY;
}
// Plan in civil time. A 30-hour window spans daily cron jitter. Old revisions
// are inert, and a per-device local date guards overlapping planning windows.
export async function plan(revision:string|null=null){
  const sql=membershipDb();
  const events=await sql`
   WITH slots AS (
    SELECT revision, rule->>'coach' AS coach, local_day::date AS day,
      (local_day::date + (rule->>'time')::time) AT TIME ZONE zone AS instant
    FROM coach_reminders r
    CROSS JOIN LATERAL jsonb_array_elements(r.rules) rule
    CROSS JOIN generate_series(0,2) n
    CROSS JOIN LATERAL (SELECT (now() AT TIME ZONE r.zone)::date + n AS local_day) dates
    WHERE (${revision}::uuid IS NULL OR r.revision=${revision}::uuid)
      AND (rule->'days') @> to_jsonb(extract(dow from local_day)::int)
      AND EXISTS (SELECT 1 FROM public.coach_tool_members m WHERE m.clerk_user_id=r.member_id AND m.access_active)
   )
   SELECT revision,coach,day::text,extract(epoch from instant)::bigint::text AS due
   FROM slots WHERE instant > now() AND instant <= now()+interval '30 hours'
   ORDER BY instant`;
  for(let i=0;i<events.length;i+=12) await Promise.all(events.slice(i,i+12).map(async row=>{
    const due=Number(row.due);
    const event:Event={revision:row.revision,coach:row.coach,day:row.day,due};
    const delaySeconds=Math.max(0,due-Math.floor(Date.now()/1000));
    await send("coach-reminders",event,{delaySeconds,retentionSeconds:delaySeconds+1800,
      idempotencyKey:[event.revision,event.coach,due].join("-")});
  }));
  return events.length;
}
export async function deliver(e:Event){
  const now=Date.now()/1000;
  if(!configured()||!Object.hasOwn(coaches,e.coach)||!Number.isSafeInteger(e.due)||now-e.due>1200)return;
  if(now<e.due)throw new Error("Early delivery");
  const sql=membershipDb();
  const [device]=await sql`UPDATE coach_reminders r
    SET delivered=jsonb_set(delivered,ARRAY[${e.coach}::text],to_jsonb(${e.day}::text))
    WHERE revision=${e.revision}::uuid AND coalesce(delivered->>${e.coach}::text,'') < ${e.day}
    AND EXISTS(SELECT 1 FROM public.coach_tool_members m WHERE m.clerk_user_id=r.member_id AND m.access_active)
    RETURNING subscription,member_id,
      EXISTS(SELECT 1 FROM public.coach_personal d WHERE d.member_id=r.member_id
       AND d.coach=${e.coach} AND d.slot=${e.day}
       AND (d.details->>'done'='true' OR d.details->>'tomorrow'='true' OR d.details->>'step'='Skip today')) AS quiet`;
  if(!device||device.quiet||!validEndpoint(device.subscription.endpoint)) return;
  const info={...coaches[e.coach]};
  // Keep names, goal text and private notes off the lock screen.
  if(e.coach==="life"||e.coach==="career"){
    try{
      const [focus]=e.coach==="life"
        ?await sql`SELECT EXISTS(SELECT 1 FROM coach_journal_entries WHERE member_id=${device.member_id}
          AND kind='daily' AND entry_id=${e.day}) AS complete`
        :await sql`SELECT EXISTS(SELECT 1 FROM coach_journal_entries WHERE member_id=${device.member_id}
          AND kind='interview' AND payload->>'date' BETWEEN ${e.day} AND (${e.day}::date+2)::text) AS upcoming`;
      if(focus.complete)info.body="Check-in saved. Review your next step or check off a habit.";
      if(focus.upcoming)info.body="Have a minute to practice before your upcoming interview?";
    }catch{/* Deliver the standard reminder if progress is unavailable. */}
  }
  try{
    await webpush.sendNotification(device.subscription,JSON.stringify({...info,coach:e.coach}),{
      TTL:1200,timeout:10000,vapidDetails:{subject:"https://www.aicoachdir.com/contact",
      publicKey:process.env.REMINDER_PUBLIC_KEY!,privateKey:process.env.REMINDER_PRIVATE_KEY!}});
  }catch(err){
    const code=(err as {statusCode?:number}).statusCode;
    if(code===404||code===410){
      await sql`DELETE FROM coach_reminders WHERE revision=${e.revision}::uuid`;
      return;
    }
    await sql`UPDATE coach_reminders SET delivered=delivered - ${e.coach}::text
      WHERE revision=${e.revision}::uuid AND delivered->>${e.coach}::text=${e.day}`;
    throw new Error("Push temporarily unavailable");
  }
}
