import {membershipDb} from "@/lib/fitnessMembershipDb";
import {keys,names} from "@/lib/daily";
import s from "./owner.module.css";

// Render only inside the owner-verified page. Return counts, never member content.
export default async function Engagement(){
 const sql=membershipDb();
 const [usage,features]=await Promise.all([
  sql`WITH activity AS (
    SELECT CASE WHEN lower(coach)='budgeting' THEN 'budget' ELSE lower(coach) END AS coach,
      member_key, bool_or(changed_at>=now()-interval '7 days') AS recent,
      bool_or(changed_at<now()-interval '7 days') AS prior
    FROM shared_ai_usage_requests WHERE status='completed' AND changed_at>=now()-interval '14 days'
    GROUP BY 1,2
   )
   SELECT coach,count(*) FILTER(WHERE recent)::int AS active,count(*) FILTER(WHERE prior)::int AS eligible,
    count(*) FILTER(WHERE recent AND prior)::int AS returning_count
   FROM activity GROUP BY coach`.catch(()=>null),
  sql`SELECT coach,
     count(distinct member_id) FILTER(WHERE slot ~ '^[0-9]{4}-')::int AS checkins,
     count(*) FILTER(WHERE slot ~ '^[0-9]{4}-' AND details->>'done'='true')::int AS completed,
     count(distinct member_id) FILTER(WHERE slot='profile' AND details ? 'focus')::int AS profiles,
     count(distinct member_id) FILTER(WHERE slot='profile' AND details ? 'link' AND (details->'link'->>'expires')::bigint>extract(epoch from now())*1000)::int AS sharing
    FROM public.coach_personal WHERE (slot='profile' OR updated_at>=now()-interval '30 days') GROUP BY coach`.catch(()=>null)
 ]);
 return <section><h2>Who comes back each week?</h2>
  <p>Returning members sent a completed message to the same coach in each of the last two seven-day periods.</p>
  {!usage&&<p>Message activity unavailable.</p>}
  {!features&&<p>Feature activity unavailable.</p>}
  <div className={s.coachStats}>{keys.map(k=>{
   const row=usage?.find(x=>x.coach===k), f=features?.find(x=>x.coach===k);
   const prior=Number(row?.eligible||0),returned=Number(row?.returning_count||0);
   return <article key={k}><h3>{names[k]}</h3>
    {usage&&<><b>{row?.active??0} active in 7 days</b>
    <p>{prior?returned+" of "+prior+" returned ("+Math.round(100*returned/prior)+"%)":"No prior week activity"}</p></>}
    {features&&<><small>30 days · {f?.checkins??0} members checked in · {f?.completed??0} completed priorities</small>
    <small>Now · {f?.profiles??0} preference profiles · {f?.sharing??0} sharing updates</small></>}
   </article>
  })}</div>
  <small>Message activity uses shared allowance IDs. A trial converting to a paid plan can have a different ID. Feature counts use saved records and exclude cleared entries. A member can use multiple coaches.</small>
 </section>
}
