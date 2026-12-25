import {auth,currentUser,reverificationErrorResponse} from "@clerk/nextjs/server";
import {SITE_ORIGIN} from "@/lib/siteUrl";
import {isDirectoryOwner} from "@/lib/ownerAccess";
import {requestDeletion} from "@/lib/deletionRequests";
import {membershipDb} from "@/lib/fitnessMembershipDb";

const result=(status:number)=>Response.json({ok:status===200},{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:Request){
  if(process.env.VERCEL_ENV!=="production" || req.headers.get("origin")!==SITE_ORIGIN ||
    req.headers.get("content-type")?.split(";")[0]!=="application/json")return result(403);
  const {userId,has}=await auth();
  if(!userId)return result(401);
  const body=await req.json().catch(()=>null);
  if(!body || body.confirmation!=="DELETE" || body.acknowledged!==true ||
    !["request","complete"].includes(body.action))return result(400);
  if(!has({reverification:"strict"}))return reverificationErrorResponse("strict");
  const user=await currentUser();
  const primary=user?.emailAddresses.find(a=>a.id===user.primaryEmailAddressId);
  if(!user || user.id!==userId || primary?.verification?.status!=="verified")return result(403);
  try{
    if(body.action==="complete"){
      if(!isDirectoryOwner(user) || typeof body.ticket!=="string" ||
         !/^[a-f0-9-]{36}$/.test(body.ticket))return result(403);
      // Clear only the completed queue entry. This does not erase the member.
      const sql=membershipDb();
      await sql`DELETE FROM account_deletion_requests WHERE request_id=${body.ticket}::uuid`;
    }else{
      if(body.account!==userId || body.address!==primary.emailAddress)return result(409);
      await requestDeletion(userId,primary.emailAddress.trim().toLowerCase());
    }
    return result(200);
  }catch{return result(503)}
}
