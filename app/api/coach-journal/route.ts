import {careerTester} from "@/lib/careerCoachAccess";
import {lifeTester} from "@/lib/lifeCoachAccess";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import {dateInZone,monday} from "@/lib/progress";
import {careerKinds,lifeKinds,validFields} from "@/lib/coachTools";

export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const fail=(status:number)=>reply({ok:false},status);
export async function POST(req:Request){
 if(process.env.VERCEL_ENV!=="production"||req.headers.get("origin")!=="https://www.aicoachdir.com"||!req.headers.get("content-type")?.startsWith("application/json"))return fail(403);
 try{
  const raw=await req.text();
  if(raw.length>40000)return fail(413);
  const {coach,op,kind,id,fields,version,zone,day}=JSON.parse(raw);
  if(!["life","career"].includes(coach)||!["read","save","remove"].includes(op)||typeof zone!=="string"||zone.length>80)return fail(400);
  const career=coach==="career",kinds=career?careerKinds:lifeKinds;
  const member=career?(await careerTester())?.id:await lifeTester();
  if(!member)return fail(403);
  const sql=membershipDb(),today=dateInZone(zone);
  const [branch]=await sql`SELECT current_setting('neon.branch_id',true) AS branch`;
  if(branch?.branch!=="br-sparkling-glitter-aucpz59d")return fail(503);
  if(op==="read"){
   const entries=await sql`SELECT kind,entry_id AS id,created_day::text AS day,payload AS fields,version
     FROM public.coach_journal_entries WHERE member_id=${member} AND kind IN (${kinds[0]},${kinds[1]},${kinds[2]}) ORDER BY created_at DESC`;
   return reply({entries,today});
  }
  if(!kinds.includes(kind)||typeof id!=="string"||!Number.isSafeInteger(version)||version<0)return fail(400);
  const dated=kind==="daily"||kind==="reflection";
  if(dated?!/^\d{4}-\d\d-\d\d$/.test(id):!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id))return fail(400);
  if(op==="remove"){
   const removed=await sql`DELETE FROM public.coach_journal_entries WHERE member_id=${member} AND kind=${kind} AND entry_id=${id} AND version=${version} RETURNING version`;
   return removed.length?reply({ok:true}):fail(409);
  }
  if(day!==today||dated&&id!==(kind==="daily"?today:monday(today)))return fail(409);
  if(!validFields(kind,fields)||version>0&&!dated&&kind!=="plan")return fail(400);
  const changed=version===0?
   await sql`INSERT INTO public.coach_journal_entries(member_id,kind,entry_id,created_day,payload)
    VALUES(${member},${kind},${id},${today}::date,${JSON.stringify(fields)}::jsonb) ON CONFLICT DO NOTHING RETURNING version`:
   await sql`UPDATE public.coach_journal_entries SET payload=${JSON.stringify(fields)}::jsonb,version=version+1
    WHERE member_id=${member} AND kind=${kind} AND entry_id=${id} AND version=${version} RETURNING version`;
  return changed.length?reply({ok:true}):fail(409);
 }catch{return fail(503)}
}
