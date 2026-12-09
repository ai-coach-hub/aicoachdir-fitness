import {newTierSignupsEnabled,approvedLiveTierCatalog} from "./newTierCatalog";
import {membershipOffer,priceMatchesOffer,type Tier} from "./prepaidMembership.mjs";
import {parsePrepaidCatalog,type PrepaidMonths} from "./prepaidCommerce.mjs";

// The catalog persists for already-paid terms even when new prepaid purchases are paused.
export function approvedLivePrepaidCatalog(){
 if(process.env.VERCEL_ENV!=="production")return null;
 const map=parsePrepaidCatalog(process.env.LIVE_PREPAID_PRICE_CATALOG);
 if(!map)return null;
 try{const monthly=Object.values(approvedLiveTierCatalog());if(Object.values(map).some(id=>monthly.includes(id)))return null;}catch{return null;}
 return map;
}
export function prepaidSignupsEnabled(){
 // Independently require release of the paid-term ledger and all existing billing gates.
 return newTierSignupsEnabled()&&process.env.LIVE_PREPAID_SIGNUPS_ENABLED==="true"&&
  process.env.PREPAID_PAID_TERM_LEDGER_APPROVED==="true"&&Boolean(approvedLivePrepaidCatalog());
}
export async function checkedPrepaidPrice(tier:unknown,months:PrepaidMonths,stripe:(path:string)=>Promise<Record<string,unknown>>){
 if(!prepaidSignupsEnabled())throw Error("Prepaid membership enrollment is not released");
 const offer=membershipOffer(tier,months),catalog=approvedLivePrepaidCatalog();
 if(!offer||!catalog)throw Error("Invalid prepaid membership");
 const priceId=catalog[`${offer.tier}_${months}`];
 const price=await stripe("/prices/"+encodeURIComponent(priceId));
 if(!priceMatchesOffer(price,priceId,offer.tier,months,true))throw Error("Prepaid membership price did not verify");
 return {tier:offer.tier,priceId,cents:offer.totalCents,messages:offer.messages};
}
export function prepaidSelectionForPrice(priceId:unknown){
 const catalog=approvedLivePrepaidCatalog();if(!catalog||typeof priceId!=="string")return null;
 for(const tier of ["starter","growth","premium","elite"] as const)for(const months of [3,6,12] as const)
  if(catalog[`${tier}_${months}`]===priceId)return {tier,months,priceId};
 return null;
}
