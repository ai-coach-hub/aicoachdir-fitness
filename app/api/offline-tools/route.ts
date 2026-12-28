import { currentUser } from "@clerk/nextjs/server";
import { createHash } from "node:crypto";
import { membershipDb, memberHasFitnessAccess } from "@/lib/fitnessMembershipDb";
import { lifeTester } from "@/lib/lifeCoachAccess";
import { listLifeGoals } from "@/lib/lifeCoachStore";
import { careerTester } from "@/lib/careerCoachAccess";
import { uuid } from "@/lib/careerCoachStore";
import { GET as workouts, POST as complete } from "../fitness/chat/route";

export const dynamic = "force-dynamic";
const send = (data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const fail = (status:number)=>send({ok:false},status);
const hash = (value:string)=>createHash("sha256").update(value).digest("hex");
const done = ()=>send({ok:true});
const clean = (v:unknown,max:number):v is string=>typeof v==="string"&&!!v.trim()&&v.length<=max&&!v.includes("\0");

export async function POST(request:Request) {
  if(process.env.VERCEL_ENV!=="production" || request.headers.get("origin")!=="https://www.aicoachdir.com" ||
     !request.headers.get("content-type")?.startsWith("application/json")) return fail(403);
  try {
    const raw=await request.text();
    if(raw.length>5000)return fail(413);
    const op=JSON.parse(raw);
    const u=await currentUser();
    const primary=u?.emailAddresses.find(e=>e.id===u.primaryEmailAddressId);
    if(!u||primary?.verification?.status!=="verified")return fail(401);
    const email=primary.emailAddress.trim().toLowerCase(),id=u.id;
    const owner=hash(JSON.stringify([id,email]));
    if(op.owner!==owner && !(op.type==="read"&&!op.owner))return fail(403);
    if(!await memberHasFitnessAccess(email,id))return fail(403);
    const sql=membershipDb();
    const [branch]=await sql`SELECT current_setting('neon.branch_id',true) AS branch`;
    if(branch?.branch!=="br-sparkling-glitter-aucpz59d")return fail(503);

    if(op.type==="read"){
      const [fitness,months,life,career]=await Promise.all([
        workouts().then(async r=>{
          if(!r.ok)return null;
          const d=await r.json();
          if(!d.ok)return null;
          return {plan:d.plan??null,history:(d.historyEntries||[]).filter((h:any)=>h?.completedAt)
            .map((h:any)=>({workoutId:h.workoutId,date:h.scheduledDate,title:h.title}))};
        }).catch(()=>null),
        sql`SELECT month_key AS month,budget_json AS budget FROM budget_member_months
          WHERE member_email=${email} ORDER BY abs((substring(month_key,1,4)::int-extract(year from current_date))*12+substring(month_key,6,2)::int-extract(month from current_date)) LIMIT 12`.catch(()=>null),
        (async()=>{
          if(await lifeTester()!==id)return null;
          const goals=await listLifeGoals(id);
          const scores=await sql`SELECT item_key,score,version FROM member_progress WHERE member_id=${id} AND kind='goal'`;
          return goals.map(g=>{
            const key=hash(g.text.toLowerCase()),row=scores.find(s=>s.item_key===key);
            return {key,text:g.text,score:Number(row?.score||0),version:Number(row?.version||0)};
          });
        })().catch(()=>null),
        (async()=>{
          if((await careerTester())?.id!==id)return null;
          return await sql`SELECT id,title,kind,completed,target_date::text,updated_at::text AS rev
            FROM career_plan_items WHERE member_id=${id} ORDER BY updated_at DESC LIMIT 100`;
        })().catch(()=>null)
      ]);
      return send({owner,fitness,months,life,career});
    }
    if(!uuid(op.token))return fail(400);
    if(op.type==="workout"){
      if(!clean(op.workoutId,160)||!clean(op.date,10)||!clean(op.zone,100))return fail(400);
      const snapshot=await workouts();
      if(!snapshot.ok)return fail(snapshot.status);
      const current=await snapshot.json();
      if(!current.ok)return fail(503);
      const existing=current.historyEntries?.find((h:any)=>h?.completedAt&&(op.flex?
        h.completionId===op.token:h.workoutId===op.workoutId&&h.scheduledDate===op.date));
      if(existing)return existing.workoutId===op.workoutId && existing.scheduledDate===op.date &&
        existing.actualDurationMinutes===op.minutes && String(existing.notes||"").trim()===String(op.notes||"").trim()?done():fail(409);
      const plan=current.plan,next=plan?.nextPlan?.plan||plan?.nextPlan;
      const part=op.flex?plan:[plan,next].find(p=>p?.weekSchedule?.some((r:any)=>r?.date===op.date&&r.workoutId===op.workoutId));
      const w=part?.workouts?.[op.workoutId];
      if(!w||String(part.planId||plan?.planId||"")!==op.planId||(w.title||w.name||op.workoutId)!==op.title)return fail(409);
      const body={action:"complete_workout",workoutId:op.workoutId,scheduledDate:op.date,
        timeZone:op.zone,completionId:op.token,completionMode:op.flex?"flexible":undefined,
        notes:typeof op.notes==="string"?op.notes.slice(0,280):"",actualDurationMinutes:op.minutes??undefined};
      const r=await complete(new Request(new URL("/api/fitness/chat",request.url),{
        method:"POST",headers:{"Content-Type":"application/json","Origin":"https://www.aicoachdir.com"},body:JSON.stringify(body)
      }));
      return r.ok && (await r.json()).ok ? done() : fail(r.ok?503:r.status);
    }
    if(op.type==="expense"){
      if(!clean(op.itemId,180)||!clean(op.date,10)||!/^\d{4}-\d\d-\d\d$/.test(op.date)||
         !Number.isSafeInteger(op.cents)||op.cents<=0||op.cents>999999999||
         typeof op.note!=="string"||op.note.length>200)return fail(400);
      const month=op.date.slice(0,7);
      if(!Number.isFinite(Date.parse(op.date))||new Date(op.date).toISOString().slice(0,10)!==op.date)return fail(400);
      const expense=JSON.stringify([{id:op.token,date:op.date,itemId:op.itemId,amount:op.cents/100,note:op.note}]);
      // Append to the latest budget, never replay a stale monthly document.
      const added=await sql`UPDATE budget_member_months
        SET budget_json=jsonb_set(budget_json,'{expenses}',(budget_json->'expenses') || ${expense}::jsonb),
          version=version+1,updated_at=now()
        WHERE member_email=${email} AND month_key=${month}
          AND jsonb_typeof(budget_json->'expenses')='array'
          AND octet_length(budget_json::text)<248000
          AND EXISTS(SELECT 1 FROM jsonb_array_elements(budget_json->'groups') g,
            jsonb_array_elements(g->'items') i WHERE i->>'id'=${op.itemId})
          AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(budget_json->'expenses') e WHERE e->>'id'=${op.token})
        RETURNING version`;
      if(added.length)return done();
      const prior=await sql`SELECT 1 FROM budget_member_months WHERE member_email=${email} AND month_key=${month}
        AND (budget_json->'expenses') @> ${expense}::jsonb`;
      return prior.length?done():fail(409);
    }
    if(op.type==="career"){
      if((await careerTester())?.id!==id)return fail(403);
      if(!clean(op.title,500)||!["goal","action"].includes(op.kind)||typeof op.completed!=="boolean"||!uuid(op.id))return fail(400);
      const result=op.rev==null?
        await sql`INSERT INTO career_plan_items(member_id,id,title,kind,completed)
          VALUES(${id},${op.id}::uuid,${op.title},${op.kind},${op.completed})
          ON CONFLICT DO NOTHING RETURNING id`:
        await sql`UPDATE career_plan_items SET completed=${op.completed},updated_at=now()
          WHERE member_id=${id} AND id=${op.id}::uuid AND updated_at::text=${op.rev} AND title=${op.title} RETURNING id`;
      if(result.length)return done();
      const same=await sql`SELECT 1 FROM career_plan_items WHERE member_id=${id} AND id=${op.id}::uuid
        AND completed=${op.completed} AND title=${op.title} AND kind=${op.kind}`;
      return same.length?done():fail(409);
    }
    if(op.type==="goal"||op.type==="score"){
      if(await lifeTester()!==id)return fail(403);
      const goals=await listLifeGoals(id);
      if(op.type==="goal"){
        if(!clean(op.text,380)||/\b(?:what|which) (?:was|is|were|are) my (?:goal|priority)\b/i.test(op.text))return fail(400);
        const thread="life-coach-"+op.token,body="My goal is to "+op.text.trim();
        await sql`WITH added AS (
          INSERT INTO life_chat_threads(member_id,id,title) VALUES(${id},${thread},${body.slice(0,85)})
          ON CONFLICT DO NOTHING RETURNING member_id,id
        ) INSERT INTO life_chat_messages(member_id,conversation_id,role,body)
          SELECT member_id,id,'user',${body} FROM added`;
        return done();
      }
      if(!goals.some(g=>hash(g.text.toLowerCase())===op.key)||![0,25,50,75,100].includes(op.score)||
         !Number.isSafeInteger(op.version))return fail(409);
      const changed=op.version===0?
        await sql`INSERT INTO member_progress(member_id,kind,item_key,label,score,prep,created_day,changed_day)
          VALUES(${id},'goal',${op.key},'',${op.score},0,current_date,current_date)
          ON CONFLICT DO NOTHING RETURNING version`:
        await sql`UPDATE member_progress SET score=${op.score},version=version+1,changed_day=current_date
          WHERE member_id=${id} AND item_key=${op.key} AND kind='goal' AND version=${op.version} RETURNING version`;
      if(changed.length)return done();
      const same=await sql`SELECT 1 FROM member_progress WHERE member_id=${id} AND kind='goal'
        AND item_key=${op.key} AND score=${op.score}`;
      return same.length?done():fail(409);
    }
    return fail(400);
  }catch{return fail(503)}
}
