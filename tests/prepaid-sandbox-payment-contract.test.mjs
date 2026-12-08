import test from "node:test";
import assert from "node:assert/strict";
import {membershipOffer,prepaidMonthlyWindows,TIER_CATALOG} from "../lib/prepaidMembership.mjs";
import {verifiedPrepaidInvoiceTerm,invoicePaymentIntentId,chargeMatchesPaidTerm} from "../lib/prepaidPaidTerm.mjs";

// Shape, amounts, and timestamps observed in the Dec 8 sandbox payment.
// IDs anonymized; subsequent renewal cases are synthetic (not Stripe clock results).
const s0=1796763337,e0=1804539337;
const expected={tier:"growth",months:3,priceId:"price_QASandbox",customerId:"cus_QASandbox",subscriptionId:"sub_QASandbox",live:false};
const price={id:expected.priceId,active:true,livemode:false,type:"recurring",currency:"usd",unit_amount:4050,recurring:{interval:"month",interval_count:3,usage_type:"licensed"}};
const sub={id:expected.subscriptionId,customer:expected.customerId,status:"active",livemode:false,billing_cycle_anchor:s0,latest_invoice:"in_QASandbox",cancel_at_period_end:true,items:{has_more:false,data:[{id:"si_QASandbox",quantity:1,price,current_period_start:s0,current_period_end:e0}]}};
const invoice={id:"in_QASandbox",object:"invoice",livemode:false,customer:expected.customerId,status:"paid",currency:"usd",amount_remaining:0,billing_reason:"subscription_create",amount_paid:4050,total:4050,status_transitions:{paid_at:s0},parent:{subscription_details:{subscription:sub.id}}};
const line={amount:4050,quantity:1,currency:"usd",period:{start:s0,end:e0},pricing:{price_details:{price:price.id}},parent:{subscription_item_details:{subscription:sub.id,subscription_item:"si_QASandbox",proration:false}}};
const payments={has_more:false,data:[{invoice:invoice.id,status:"paid",livemode:false,amount_paid:4050,currency:"usd",payment:{type:"payment_intent",payment_intent:"pi_QASandbox"}}]};
const charge={id:"ch_QASandbox",object:"charge",status:"succeeded",customer:expected.customerId,livemode:false,currency:"usd",paid:true,captured:true,amount:4050,amount_captured:4050,amount_refunded:0,refunded:false,disputed:false};
test("observed sandbox payment matches production proof format",()=>{
 const proof=verifiedPrepaidInvoiceTerm(invoice,{has_more:false,data:[line]},sub,expected);
 assert.ok(proof);
 assert.equal(proof.amountPaid,4050);
 assert.equal(proof.limitUses,200);
 assert.equal(invoicePaymentIntentId(invoice,payments),"pi_QASandbox");
 assert.equal(chargeMatchesPaidTerm(charge,{chargeId:charge.id,customerId:expected.customerId,amountPaid:4050,live:false}),true);
 const windows=prepaidMonthlyWindows(sub,expected);
 assert.equal(windows.length,3);
 assert.equal(windows.at(-1).periodEnd,new Date(e0*1000).toISOString());
 assert.ok(windows.every(w=>w.limitUses===200));
 assert.equal(prepaidMonthlyWindows({...sub,status:"canceled"},expected),null);
});
test("each prepaid tier uses its same monthly allowance at every renewal boundary",()=>{
 const ts=(y,m,d)=>Date.UTC(y,m,d,18,0,0)/1000;
 for(const p of TIER_CATALOG)for(const months of [3,6,12]){
  const offer=membershipOffer(p.tier,months);
  const x={...expected,tier:p.tier,months};
  const anchor=ts(2028,0,31);
  function boundary(offset){const a=new Date(Date.UTC(2028,offset+1,0,18,0,0));return a.getTime()/1000;}
  let priorEnd=null;
  for(let cycle=0;cycle<3;cycle++){
   const begin=boundary(months*cycle),end=boundary(months*(cycle+1));
   const id="in_QARenewal"+cycle;
   const ss={...sub,billing_cycle_anchor:anchor,latest_invoice:id,cancel_at_period_end:false,items:{has_more:false,data:[{...sub.items.data[0],current_period_start:begin,current_period_end:end,price:{...price,unit_amount:offer.totalCents,recurring:{interval:offer.interval,interval_count:offer.intervalCount,usage_type:"licensed"}}}]}};
   const ii={...invoice,id,amount_paid:offer.totalCents,total:offer.totalCents,billing_reason:cycle===0?"subscription_create":"subscription_cycle",status_transitions:{paid_at:begin}};
   const ll={...line,amount:offer.totalCents,period:{start:begin,end}};
   const proof=verifiedPrepaidInvoiceTerm(ii,{has_more:false,data:[ll]},ss,x);
   assert.ok(proof,p.tier+" / "+months+" / "+cycle);
   const w=prepaidMonthlyWindows(ss,x);
   assert.equal(w.length,months);
   assert.ok(w.every((v,i)=>v.limitUses===p.messages&&(i===0||v.periodStart===w[i-1].periodEnd)));
   if(priorEnd)assert.equal(w[0].periodStart,priorEnd);
   priorEnd=w.at(-1).periodEnd;
   assert.equal(verifiedPrepaidInvoiceTerm({...ii,status:"open",amount_remaining:offer.totalCents},{has_more:false,data:[ll]},ss,x),null);
   assert.equal(verifiedPrepaidInvoiceTerm({...ii,id:"in_QAOld"},{has_more:false,data:[ll]},ss,x),null);
  }
 }
});
