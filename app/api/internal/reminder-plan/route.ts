import {timingSafeEqual} from "node:crypto";
import {configured,plan} from "@/lib/reminderServer";
export const maxDuration=60;
export async function GET(req:Request){
  const secret=process.env.CRON_SECRET;
  const token=Buffer.from(req.headers.get("authorization")||"");
  const expected=Buffer.from("Bearer "+secret);
  if(!secret||token.length!==expected.length||!timingSafeEqual(expected,token))return new Response(null,{status:401});
  if(!configured())return new Response(null,{status:503});
  return Response.json({scheduled:await plan()});
}
