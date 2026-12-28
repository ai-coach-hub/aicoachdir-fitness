import {auth} from "@clerk/nextjs/server";
import {randomUUID} from "node:crypto";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import {validEndpoint,validRules,validZone} from "@/lib/reminderRules";
import {configured,plan} from "@/lib/reminderServer";
import {careerLive} from "@/lib/careerCoachAccess";
import {lifeTester} from "@/lib/lifeCoachAccess";

function result(data:object,status=200){
  return Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(req:Request){
  if(!configured())return result({error:"Reminders are unavailable here."},503);
  if(req.headers.get("origin")!==new URL(req.url).origin ||
     !req.headers.get("content-type")?.startsWith("application/json"))return result({},403);
  const {userId}=await auth();
  if(!userId)return result({error:"Please sign in again."},401);
  try{
    const raw=await req.text();
    if(raw.length>8192)return result({},413);
    const {action,subscription,rules,zone}=JSON.parse(raw);
    const endpoint=subscription?.endpoint;
    if(!validEndpoint(endpoint))return result({error:"Unsupported push service."},400);
    const sql=membershipDb();
    if(action==="off"){
      await sql`DELETE FROM coach_reminders WHERE member_id=${userId} AND endpoint=${endpoint}`;
      return result({ok:true});
    }
    if(action==="read"){
      const [device]=await sql`SELECT rules,zone FROM coach_reminders WHERE member_id=${userId} AND endpoint=${endpoint}`;
      return result(device||{rules:[]});
    }
    const keys=subscription.keys;
    if(action!=="save"||!validRules(rules)||!validZone(zone)||
      !/^[A-Za-z0-9_-]{87}$/.test(keys?.p256dh||"")||!/^[A-Za-z0-9_-]{22}$/.test(keys?.auth||""))
      return result({error:"Check your days, times and notification permission."},400);
    const [member]=await sql`SELECT 1 FROM public.coach_tool_members WHERE clerk_user_id=${userId} AND access_active LIMIT 1`;
    if(!member || (rules.some(r=>r.coach==="career")&&!careerLive()) ||
      (rules.some(r=>r.coach==="life")&&await lifeTester()!==userId))
      return result({error:"Check your coach access in the dashboard."},403);
    const revision=randomUUID();
    const clean=rules.map(({coach,time,days})=>({coach,time,days}));
    const sub={endpoint,keys:{auth:keys.auth,p256dh:keys.p256dh}};
    const [saved]=await sql`INSERT INTO coach_reminders (member_id,endpoint,subscription,rules,zone,revision)
      SELECT ${userId},${endpoint},${JSON.stringify(sub)}::jsonb,${JSON.stringify(clean)}::jsonb,${zone},${revision}::uuid
      WHERE (SELECT count(*) FROM coach_reminders WHERE member_id=${userId} AND endpoint<>${endpoint})<8
      ON CONFLICT(endpoint) DO UPDATE SET subscription=excluded.subscription,rules=excluded.rules,zone=excluded.zone,
        revision=excluded.revision,updated_at=now()
      WHERE coach_reminders.member_id=excluded.member_id RETURNING revision`;
    if(!saved)return result({error:"This device is linked to another account or you reached the device limit."},409);
    try{await plan(revision)}catch{
      return result({error:"Settings saved, but scheduling was interrupted. Save again to retry or turn reminders off."},503);
    }
    return result({ok:true});
  }catch{return result({error:"Couldn't update reminders. Please try again."},503)}
}
