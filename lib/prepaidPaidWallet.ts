import {membershipDb,getFitnessMembershipBySubscriptionId} from "./fitnessMembershipDb";
import {stripeRequest,stripeMode} from "./stripeServer";
import {prepaidSelectionForPrice} from "./prepaidPriceCatalog";
import {prepaidMonthlyWindows,membershipOffer} from "./prepaidMembership.mjs";
import {billingMetadataMatches} from "./prepaidCommerce.mjs";
import {stripeObjectId,verifiedPrepaidInvoiceTerm,chargeMatchesPaidTerm,invoicePaymentIntentId} from "./prepaidPaidTerm.mjs";
import {sharedUsageMemberKey} from "./sharedUsageMemberIdentity";
import {TERMS_VERSION,tierTermsSelection,membershipAcceptanceText} from "./termsAcceptance";

type R=Record<string,unknown>;
const obj=(v:unknown):R=>v&&typeof v==="object"&&!Array.isArray(v)?v as R:{};
const iso=(v:unknown)=>new Date(String(v)).toISOString();
function selection(sub:R){
 const items=obj(sub.items),item=Array.isArray(items.data)&&items.data.length===1?obj(items.data[0]):{};
 return prepaidSelectionForPrice(stripeObjectId(item.price));
}
function ledgerEnabled(){
 return process.env.VERCEL_ENV==="production"&&stripeMode()==="live"&&process.env.PREPAID_PAID_TERM_LEDGER_APPROVED==="true";
}
async function checkedDb(){
 if(!ledgerEnabled())throw Error("Prepaid ledger not released");
 const sql=membershipDb();
 const branch=await sql`SELECT current_setting('neon.branch_id',true) AS id`;
 if(branch.length!==1||branch[0]?.id!=="br-sparkling-glitter-aucpz59d")throw Error("Prepaid ledger branch mismatch");
 return sql;
}
async function paidCharge(invoice:R,customerId:string,amountPaid:number){
 const payments=invoice.payment_intent?null:await stripeRequest("/invoice_payments?"+new URLSearchParams({invoice:String(invoice.id),limit:"100"}));
 const intentId=invoicePaymentIntentId(invoice,payments);
 if(!intentId)throw Error("Prepaid payment allocation unavailable");
 const intent=await stripeRequest("/payment_intents/"+encodeURIComponent(intentId));
 const chargeId=stripeObjectId(intent.latest_charge);
 if(intent.id!==intentId||intent.livemode!==true||intent.status!=="succeeded"||
  stripeObjectId(intent.customer)!==customerId||intent.currency!=="usd"||intent.amount_received!==amountPaid||
  !/^ch_[A-Za-z0-9]+$/.test(chargeId)||
  (invoice.charge&&stripeObjectId(invoice.charge)!==chargeId))throw Error("Prepaid payment intent mismatch");
 const charge=await stripeRequest("/charges/"+encodeURIComponent(chargeId));
 if(stripeObjectId(charge.payment_intent)!==intentId||!chargeMatchesPaidTerm(charge,{chargeId,customerId,amountPaid,live:true}))
  throw Error("Prepaid charge not verified");
 return chargeId;
}
/** Called only after signature verification by the existing invoice.paid webhook.
 * Never creates a subscription, changes billing, or allocates a term from a browser.
 */
export async function recordPaidPrepaidTerm(invoice:R,sub:R,signedWebhook:boolean):Promise<"ignored"|"created"|"already_created">{
 const chosen=selection(sub);
 if(!chosen)return "ignored";
 if(!signedWebhook||!ledgerEnabled())throw Error("Prepaid ledger not enabled");
 const customerId=stripeObjectId(sub.customer),subscriptionId=stripeObjectId(sub);
 const expected={...chosen,customerId,subscriptionId,live:true};
 const invoiceId=stripeObjectId(invoice);
 if(!/^in_[A-Za-z0-9]+$/.test(invoiceId))throw Error("Invalid prepaid invoice");
 const lines=await stripeRequest("/invoices/"+encodeURIComponent(invoiceId)+"/lines?limit=100");
 const proof=verifiedPrepaidInvoiceTerm(invoice,lines,sub,expected);
 if(!proof)throw Error("Prepaid paid term mismatch");
 const member=await getFitnessMembershipBySubscriptionId(subscriptionId);
 if(!member||member.access_active!==true||member.stripe_customer_id!==customerId||
  !/^user_[A-Za-z0-9_-]{8,128}$/.test(String(member.clerk_user_id||"")))throw Error("Prepaid membership binding pending");
 const email=String(member.email||"").trim().toLowerCase();
 const customer=await stripeRequest("/customers/"+encodeURIComponent(customerId));
 if(customer.id!==customerId||customer.deleted||String(customer.email||"").trim().toLowerCase()!==email)throw Error("Prepaid customer mismatch");
 const meta=obj(sub.metadata),acceptanceId=String(meta.terms_acceptance_id||"");
 if(meta.clerk_user_id!==member.clerk_user_id||meta.member_email!==email||
  !/^[a-f0-9-]{36}$/i.test(acceptanceId)||!billingMetadataMatches(meta,chosen.tier,chosen.months,chosen.priceId,acceptanceId))
  throw Error("Prepaid checkout binding mismatch");
 const term=tierTermsSelection(chosen.tier,chosen.months);
 if(!term)throw Error("Prepaid consent selection missing");
 const consent=membershipAcceptanceText(chosen.tier,chosen.months);
 const sql=await checkedDb();
 const accepted=await sql`SELECT id FROM public.terms_acceptances WHERE id=${acceptanceId}::uuid AND email=${email}
  AND terms_version=${TERMS_VERSION} AND plan=${term.plan} AND price=${term.price}
  AND included_uses=${term.includedUses} AND acceptance_text=${consent}`;
 if(accepted.length!==1)throw Error("Prepaid consent missing");
 const memberKey=sharedUsageMemberKey(email,process.env.BUDGET_MEMBERSHIP_HANDOFF_SECRET||"");
 if(!memberKey)throw Error("Prepaid member key unavailable");
 const chargeId=await paidCharge(invoice,customerId,proof.amountPaid);
 const inserted=await sql`INSERT INTO public.ai_prepaid_paid_terms(
  invoice_id,stripe_subscription_id,stripe_customer_id,stripe_price_id,stripe_charge_id,member_key,tier,billing_months,
  period_start,period_end,paid_at,amount_paid,monthly_limit)
  VALUES(${invoiceId},${subscriptionId},${customerId},${chosen.priceId},${chargeId},${memberKey},${chosen.tier},${chosen.months},
  ${proof.periodStart}::timestamptz,${proof.periodEnd}::timestamptz,${proof.paidAt}::timestamptz,${proof.amountPaid},${proof.limitUses})
  ON CONFLICT DO NOTHING RETURNING invoice_id`;
 const rows=await sql`SELECT invoice_id FROM public.ai_prepaid_paid_terms WHERE invoice_id=${invoiceId}
  AND stripe_subscription_id=${subscriptionId} AND stripe_customer_id=${customerId}
  AND stripe_price_id=${chosen.priceId} AND stripe_charge_id=${chargeId} AND member_key=${memberKey}
  AND tier=${chosen.tier} AND billing_months=${chosen.months} AND period_start=${proof.periodStart}::timestamptz
  AND period_end=${proof.periodEnd}::timestamptz AND paid_at=${proof.paidAt}::timestamptz
  AND amount_paid=${proof.amountPaid} AND monthly_limit=${proof.limitUses}`;
 if(rows.length!==1)throw Error("Prepaid term ledger conflict");
 return inserted.length===1?"created":"already_created";
}
/** Read-only authorization; the existing locked shared_ai_reserve function opens
 * only the current month if needed and rejects overlapping wallets. */
export async function resolvePrepaidUsage(sub:R,memberKey:string,customerId:string,subscriptionId:string){
 const chosen=selection(sub);if(!chosen)return null;
 if(!ledgerEnabled())return null;
 const windows=prepaidMonthlyWindows(sub,{...chosen,customerId,subscriptionId,live:true});
 if(!windows?.length)return null;
 const invoiceId=stripeObjectId(sub.latest_invoice);
 const offer=membershipOffer(chosen.tier,chosen.months);
 if(!offer||!/^in_[A-Za-z0-9]+$/.test(invoiceId))return null;
 const sql=await checkedDb();
 const rows=await sql`SELECT stripe_charge_id,amount_paid,monthly_limit FROM public.ai_prepaid_paid_terms
  WHERE invoice_id=${invoiceId} AND stripe_subscription_id=${subscriptionId} AND stripe_customer_id=${customerId}
  AND stripe_price_id=${chosen.priceId} AND member_key=${memberKey} AND tier=${chosen.tier} AND billing_months=${chosen.months}
  AND period_start=${windows[0].periodStart}::timestamptz AND period_end=${windows[windows.length-1].periodEnd}::timestamptz LIMIT 2`;
 if(rows.length!==1||Number(rows[0].monthly_limit)!==offer.messages)return null;
 const chargeId=String(rows[0].stripe_charge_id),amountPaid=Number(rows[0].amount_paid);
 if(!/^ch_[A-Za-z0-9]+$/.test(chargeId)||!Number.isSafeInteger(amountPaid)||amountPaid<offer.totalCents)return null;
 // Re-check payment before authorizing messages, including partial refunds and disputes.
 const charge=await stripeRequest("/charges/"+encodeURIComponent(chargeId));
 if(!chargeMatchesPaidTerm(charge,{chargeId,customerId,amountPaid,live:true}))return null;
 const now=Date.now(),window=windows.find(w=>Date.parse(w.periodStart)<=now&&now<Date.parse(w.periodEnd));
 if(!window)return null;
 const entitlementKey="prepaid_"+chosen.tier+"_"+subscriptionId;
 const wallets=await sql`SELECT entitlement_key,period_start,period_end,limit_uses,reserved_uses,completed_uses FROM public.shared_ai_usage_periods
  WHERE member_key=${memberKey} AND period_start<${window.periodEnd}::timestamptz AND period_end>${window.periodStart}::timestamptz LIMIT 2`;
 if(wallets.length>1)return null;
 if(wallets.length===1){
  const w=wallets[0],used=Number(w.completed_uses),reserved=Number(w.reserved_uses);
  if(w.entitlement_key!==entitlementKey||iso(w.period_start)!==window.periodStart||iso(w.period_end)!==window.periodEnd||
   Number(w.limit_uses)!==window.limitUses||!Number.isSafeInteger(used)||!Number.isSafeInteger(reserved)||
   used<0||reserved<0||used+reserved>window.limitUses)return null;
 }
 return {memberKey,entitlementKey,...window};
}
export function isPrepaidSubscription(sub:R){
 const meta=obj(sub.metadata);
 return Boolean(selection(sub)||(meta.member_billing_months!==undefined&&String(meta.member_billing_months)!=="1"));
}
