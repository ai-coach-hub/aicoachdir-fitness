import {membershipOffer} from "./prepaidMembership.mjs";

export function parseBillingMonths(value) {
  if(value===undefined)return 1;
  if(typeof value==="string"&&["1","3","6","12"].includes(value))return Number(value);
  return [1,3,6,12].includes(value)?value:null;
}
export function parsePrepaidCatalog(raw) {
  if(typeof raw!=="string")return null;
  let parsed;try{parsed=JSON.parse(raw);}catch{return null;}
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))return null;
  const keys=["starter","growth","premium","elite"].flatMap(t=>[3,6,12].map(m=>t+"_"+m));
  if(Object.keys(parsed).length!==keys.length)return null;
  const values=keys.map(k=>parsed[k]);
  if(values.some(v=>typeof v!=="string"||!/^price_[A-Za-z0-9]+$/.test(v))||new Set(values).size!==keys.length)return null;
  return Object.freeze(Object.fromEntries(keys.map(k=>[k,parsed[k]])));
}
export function billingMetadataMatches(metadata,tier,months,priceId,acceptanceId) {
  if(!metadata||typeof metadata!=="object"||metadata.member_tier!==tier)return false;
  const storedMonths=metadata.member_billing_months===undefined?1:parseBillingMonths(metadata.member_billing_months);
  if(storedMonths!==months)return false;
  if(months===1)return metadata.member_price_id===undefined||metadata.member_price_id===priceId;
  return metadata.member_price_id===priceId&&metadata.terms_acceptance_id===acceptanceId;
}
export const SANDBOX_PREPAID_PRICE_IDS=Object.freeze({
  "starter_3": "price_1UkUfi3gZjBKyfbc8WaOCyO1",
  "starter_6": "price_1UkUfq3gZjBKyfbcpaAd1pbb",
  "starter_12": "price_1UkUpQ3gZjBKyfbc43aSC1vJ",
  "growth_3": "price_1UkUpS3gZjBKyfbcaR2zFaVq",
  "growth_6": "price_1UkUpT3gZjBKyfbcQWNEsdQg",
  "growth_12": "price_1UkUpU3gZjBKyfbcEHL6pvMz",
  "premium_3": "price_1UkUpW3gZjBKyfbcnSQD7jpj",
  "premium_6": "price_1UkUpY3gZjBKyfbcVoY42Bbx",
  "premium_12": "price_1UkUpZ3gZjBKyfbcRnjMDqUN",
  "elite_3": "price_1UkUpi3gZjBKyfbcQcULAisL",
  "elite_6": "price_1UkUpk3gZjBKyfbc8ix1PXXL",
  "elite_12": "price_1UkUpm3gZjBKyfbcAO3bPyWM"
});
export function prepaidTermsSelection(tier,months){
 const offer=membershipOffer(tier,months);
 if(!offer||months===1)return null;
 const amount=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(offer.totalCents/100);
 const frequency=months===12?"annually":"every "+months+" months";
 const price=amount+" "+frequency;
 return {plan:"AI Coach Directory Membership — "+offer.name+" ("+months+" months)",price,includedUses:offer.messages,
  disclosure:"I authorize "+amount+" charged upfront and automatically "+frequency+" until canceled. My "+offer.messages+" AI Coach messages reset each month, with no carryover. Cancellation stops future renewals; access continues through the paid billing period."};
}
