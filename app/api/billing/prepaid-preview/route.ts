import {NextResponse} from "next/server";
import {stripeMode,stripeRequest} from "@/lib/stripeServer";
import {SANDBOX_PREPAID_PRICE_IDS} from "@/lib/prepaidCommerce.mjs";
import {TIER_CATALOG,priceMatchesOffer,membershipOffer} from "@/lib/prepaidMembership.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(){
 if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="feature/prepaid-memberships-20261208")return NextResponse.json({ok:false},{status:404});
 if(stripeMode()!=="test")return NextResponse.json({ok:false,reason:"test_mode_required"},{status:503});
 try{
  const plans=await Promise.all(TIER_CATALOG.flatMap(t=>[3,6,12].map(async months=>{
   const priceId=SANDBOX_PREPAID_PRICE_IDS[`${t.tier}_${months as 3|6|12}`];
   const price=await stripeRequest("/prices/"+encodeURIComponent(priceId));
   return {tier:t.tier,months,amount:membershipOffer(t.tier,months)?.totalCents,verified:priceMatchesOffer(price,priceId,t.tier,months,false)};
  })));
  return NextResponse.json({ok:plans.every(p=>p.verified),plans},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({ok:false,reason:"sandbox_price_verification_failed"},{status:503});}
}
