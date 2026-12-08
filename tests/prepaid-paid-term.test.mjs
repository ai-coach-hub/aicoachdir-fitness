import test from "node:test";
import assert from "node:assert/strict";
import {verifiedPrepaidInvoiceTerm,chargeMatchesPaidTerm,invoicePaymentIntentId} from "../lib/prepaidPaidTerm.mjs";
import {readFileSync} from "node:fs";
const s=x=>Date.parse(x)/1000;
const expected={tier:"growth",months:3,priceId:"price_QA",customerId:"cus_QA",subscriptionId:"sub_QA",live:false};
const subscription={id:"sub_QA",customer:"cus_QA",status:"active",livemode:false,latest_invoice:"in_QA",billing_cycle_anchor:s("2028-01-31T18:00:00Z"),items:{has_more:false,data:[{id:"si_QA",quantity:1,current_period_start:s("2028-01-31T18:00:00Z"),current_period_end:s("2028-04-30T18:00:00Z"),price:{id:"price_QA",active:true,livemode:false,type:"recurring",currency:"usd",unit_amount:4050,recurring:{interval:"month",interval_count:3,usage_type:"licensed"}}}]}};
const invoice={id:"in_QA",object:"invoice",livemode:false,status:"paid",currency:"usd",amount_paid:4050,total:4050,amount_remaining:0,billing_reason:"subscription_create",subscription:"sub_QA",customer:"cus_QA",status_transitions:{paid_at:s("2028-01-31T18:00:00Z")},payment_intent:"pi_QA"};
const line={price:{id:"price_QA"},subscription:"sub_QA",subscription_item:"si_QA",proration:false,amount:4050,quantity:1,currency:"usd",period:{start:s("2028-01-31T18:00:00Z"),end:s("2028-04-30T18:00:00Z")}};
const lines={has_more:false,data:[line]};
test("verified term requires exact current paid full-price invoice and one recurring item",()=>{
 const proof=verifiedPrepaidInvoiceTerm(invoice,lines,subscription,expected);
 assert.equal(proof.amountPaid,4050);assert.equal(proof.limitUses,200);assert.equal(proof.periodEnd,"2028-04-30T18:00:00.000Z");
 for(const bad of [{...invoice,status:"open"},{...invoice,amount_paid:0},{...invoice,paid_out_of_band:true},{...invoice,amount_paid_out_of_band:4050},{...invoice,subscription:"sub_OTHER"},{...invoice,id:"in_OLD"},{...invoice,livemode:true}])assert.equal(verifiedPrepaidInvoiceTerm(bad,lines,subscription,expected),null);
 for(const bad of [{...lines,has_more:true},{...lines,data:[line,line]},{...lines,data:[{...line,proration:true}]},{...lines,data:[{...line,amount:4000}]},{...lines,data:[{...line,subscription_item:"si_OTHER"}]}])assert.equal(verifiedPrepaidInvoiceTerm(invoice,bad,subscription,expected),null);
});
test("modern invoice line and payment allocation forms are verified",()=>{
 const i={...invoice,subscription:undefined,parent:{subscription_details:{subscription:"sub_QA"}},payment_intent:undefined};
 const l={...line,price:undefined,subscription:undefined,subscription_item:undefined,proration:undefined,pricing:{price_details:{price:"price_QA"}},parent:{subscription_item_details:{subscription:"sub_QA",subscription_item:"si_QA",proration:false}}};
 assert.ok(verifiedPrepaidInvoiceTerm(i,{has_more:false,data:[l]},subscription,expected));
 const payment={invoice:"in_QA",livemode:false,status:"paid",currency:"usd",amount_paid:4050,payment:{type:"payment_intent",payment_intent:"pi_QA"}};
 assert.equal(invoicePaymentIntentId(i,{has_more:false,data:[payment]}),"pi_QA");
 assert.equal(invoicePaymentIntentId(i,{has_more:false,data:[payment,payment]}),null);
 assert.equal(invoicePaymentIntentId(i,{has_more:false,data:[{...payment,amount_paid:10}]}),null);
 assert.equal(invoicePaymentIntentId(invoice,null),"pi_QA");
});
test("refunds, disputes, mismatched or uncollected charges deny authorization",()=>{
 const c={id:"ch_QA",object:"charge",livemode:false,customer:"cus_QA",currency:"usd",status:"succeeded",paid:true,captured:true,amount:4050,amount_captured:4050,amount_refunded:0,refunded:false,disputed:false};
 const e={chargeId:"ch_QA",customerId:"cus_QA",amountPaid:4050,live:false};
 assert.equal(chargeMatchesPaidTerm(c,e),true);
 for(const bad of [{...c,amount_refunded:1},{...c,refunded:true},{...c,disputed:true},{...c,paid:false},{...c,captured:false},{...c,customer:"cus_OTHER"},{...c,livemode:true}])assert.equal(chargeMatchesPaidTerm(bad,e),false);
});
test("new term authority requires signed webhook and does not grant from browser or grandfathered fallback",()=>{
 const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
 const w=read("lib/prepaidPaidWallet.ts"),m=read("lib/sharedUsageMeter.ts");
 assert.match(w,/!signedWebhook\|\|!ledgerEnabled\(\)/);
 assert.match(w,/terms_acceptances/);assert.match(w,/ON CONFLICT DO NOTHING RETURNING invoice_id/);assert.match(w,/chargeMatchesPaidTerm/);
 assert.doesNotMatch(w,/INSERT INTO public\.shared_ai_usage_periods/);
 assert.match(m,/if\(isPrepaidSubscription\(sub\)\)return resolvePrepaidUsage/);
});
