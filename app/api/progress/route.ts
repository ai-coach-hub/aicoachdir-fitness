import {currentUser} from "@clerk/nextjs/server";
import {createHash} from "node:crypto";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import {careerLive} from "@/lib/careerCoachAccess";
import {lifeTester} from "@/lib/lifeCoachAccess";
import {listLifeGoals} from "@/lib/lifeCoachStore";
import {dateInZone,monthKeys,stages,summarizeBudget} from "@/lib/progress";

export const dynamic="force-dynamic";
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const fail=(status=400)=>reply({error:"Progress request unavailable"},status);
async function context(req:Request){
  const u=await currentUser();
  const primary=u?.emailAddresses.find(e=>e.id===u.primaryEmailAddressId);
  if(!u||primary?.verification?.status!=="verified"||process.env.VERCEL_ENV!=="production")return null;
  const email=primary.emailAddress.trim().toLowerCase(),sql=membershipDb(),id=u.id;
  const [member]=await sql`SELECT 1 FROM public.coach_tool_members WHERE email=${email} AND clerk_user_id=${id} AND access_active
    AND current_setting('neon.branch_id',true)='br-sparkling-glitter-aucpz59d'`;
  if(!member)return null;
  const zone=req.headers.get("x-progress-zone")||"UTC";
  if(zone.length>80 || !/^[A-Za-z0-9_+\/-]+$/.test(zone))return null;
  const today=dateInZone(zone);
  const life=await lifeTester().catch(()=>null)===id;
  return {id,email,sql,today,life,career:careerLive(),zone};
}
async function goalsFor(id:string){
  const goals=await listLifeGoals(id);
  return goals.map(g=>({text:g.text,key:createHash("sha256").update(g.text.toLowerCase()).digest("hex")}));
}
export async function GET(req:Request){
  try{
    const ctx=await context(req);
    if(!ctx)return fail(403);
    const {sql,id,email,today,zone}=ctx;
    const scope=new URL(req.url).searchParams.get("scope");
    const life=ctx.life&&scope!=="career",career=ctx.career&&scope!=="life";
    const counts=new URL(req.url).searchParams.get("counts");
    if(counts){
      if(!/^\d{4}-\d\d-\d\d$/.test(counts)||!(scope==="career"?career:scope==="life"&&life))return fail(403);
      const [aggregate]=await sql`SELECT count(*)::int AS total FROM member_progress
        WHERE member_id=${id} AND kind=${career?"application":"check"}
        AND created_day BETWEEN ${counts}::date AND (${counts}::date+6)`;
      return reply({life,career,count:aggregate.total});
    }
    const keys=monthKeys(today);
    const [rows,goals,months,plan]=await Promise.all([
      sql`SELECT kind,item_key,label,score,prep,created_day::text,changed_day::text,version FROM member_progress
        WHERE member_id=${id} AND ((kind='target' AND ${!scope}) OR (${life} AND kind IN ('check','goal','habit')) OR (${career} AND kind='application'))
        ORDER BY created_day DESC,item_key`,
      life?goalsFor(id).catch(()=>null):null,
      scope?null:sql`SELECT month_key,budget_json FROM budget_member_months WHERE member_email=${email}
        AND month_key IN (${keys[0]},${keys[1]},${keys[2]})`
        .then(data=>data.map(m=>summarizeBudget(m.month_key,m.budget_json))).catch(()=>null),
      career?sql`SELECT completed,(updated_at AT TIME ZONE ${zone})::date::text AS updated FROM career_plan_items WHERE member_id=${id}`.then(data=>data).catch(()=>null):null
    ]);
    return reply({today,life,career,rows,goals,months,plan});
  }catch{return fail(503)}
}

export async function POST(req:Request){
  if(req.headers.get("origin")!=="https://www.aicoachdir.com"||!req.headers.get("content-type")?.startsWith("application/json"))return fail(403);
  try{
    const ctx=await context(req);
    if(!ctx)return fail(403);
    const {sql,id,life,career,today}=ctx;
    const raw=await req.text();
    if(raw.length>2400)return fail();
    const {kind,key,version=0,score=0,prep=0,label="",remove=false}=JSON.parse(raw);
    if(typeof key!=="string"||typeof label!=="string"||label.length>100||
      ![score,prep,version].every(n=>Number.isSafeInteger(n)&&n>=0)||typeof remove!=="boolean")return fail();
    const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    if(kind==="target"){
      if(key!=="week"||score<1||score>14||remove)return fail();
    }else if(kind==="application"){
      if(!career||!uuid.test(key)||!label.trim()||score>=stages.length||prep>15)return fail();
    }else if(kind==="habit"){
      if(!life||!uuid.test(key)||!label.trim())return fail();
    }else if(kind==="goal"){
      if(!life||![0,25,50,75,100].includes(score)||remove||!(await goalsFor(id)).some(g=>g.key===key))return fail();
    }else if(kind==="check"){
      if(!life||!uuid.test(key))return fail();
      const mark=key+":"+today;
      if(remove)await sql`DELETE FROM member_progress WHERE member_id=${id} AND kind='check' AND item_key=${mark}`;
      else await sql`INSERT INTO member_progress(member_id,kind,item_key,created_day,changed_day)
        SELECT ${id},'check',${mark},${today}::date,${today}::date WHERE EXISTS (
        SELECT 1 FROM member_progress WHERE member_id=${id} AND kind='habit' AND item_key=${key})
        ON CONFLICT DO NOTHING`;
      return reply({ok:true});
    }else return fail();

    if(remove){
      const deleted=await sql`WITH removed AS (
        DELETE FROM member_progress WHERE member_id=${id} AND kind=${kind} AND item_key=${key} AND version=${version} RETURNING item_key
      ), cleanup AS (
        DELETE FROM member_progress WHERE member_id=${id} AND kind='check' AND ${kind}::text='habit'
        AND split_part(item_key,':',1) IN (SELECT item_key FROM removed)
      ) SELECT item_key FROM removed`;
      return deleted.length?reply({ok:true}):fail(409);
    }
    const title=kind==="habit"||kind==="application"?label.trim():"";
    const changed=version===0?
      await sql`INSERT INTO member_progress(member_id,kind,item_key,label,score,prep,created_day,changed_day)
        VALUES (${id},${kind},${key},${title},${score},${prep},${today}::date,${today}::date)
        ON CONFLICT DO NOTHING RETURNING version`:
      await sql`UPDATE member_progress SET score=${score},prep=${prep},changed_day=${today}::date,version=version+1
        WHERE member_id=${id} AND kind=${kind} AND item_key=${key} AND version=${version} RETURNING version`;
    return changed.length?reply({ok:true}):fail(409);
  }catch{return fail(503)}
}
