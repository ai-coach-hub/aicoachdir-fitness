import {currentUser} from "@clerk/nextjs/server";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import {lifeTester} from "@/lib/lifeCoachAccess";
import {careerLive} from "@/lib/careerCoachAccess";
export async function POST(req:Request){
  if(process.env.VERCEL_ENV!=="production"||req.headers.get("origin")!=="https://www.aicoachdir.com"||
    !req.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403});
  const user=await currentUser();
  const primary=user?.emailAddresses.find(e=>e.id===user.primaryEmailAddressId);
  if(!user||primary?.verification?.status!=="verified")return new Response(null,{status:401});
  const expected=req.headers.get("x-daily-member");
  if(expected&&expected!==user.id)return new Response(null,{status:403});
  try{
    const body=await req.text();
    if(body.length>2000)return new Response(null,{status:413});
    const {focus,goal,pace}=JSON.parse(body);
    if(!["fitness","budget","life","career","skip"].includes(focus)||typeof goal!=="string"||
       goal.length>180||!Number.isInteger(pace)||pace<1||pace>7)return new Response(null,{status:400});
    if((focus==="career"&&!careerLive())||(focus==="life"&&await lifeTester()!==user.id))
      return new Response(null,{status:403});
    const sql=membershipDb();
    const saved=await sql`INSERT INTO coach_onboarding(member_id,focus,goal,pace)
      SELECT ${user.id},${focus},${focus==="skip"?"":goal.trim()},${pace}
      WHERE EXISTS(SELECT 1 FROM public.coach_tool_members WHERE clerk_user_id=${user.id}
        AND email=${primary.emailAddress.toLowerCase().trim()} AND access_active)
      ON CONFLICT(member_id) DO UPDATE SET focus=excluded.focus,goal=excluded.goal,pace=excluded.pace,updated_at=now()
      RETURNING focus`;
    return new Response(null,{status:saved.length?204:403});
  }catch{return new Response(null,{status:503})}
}
