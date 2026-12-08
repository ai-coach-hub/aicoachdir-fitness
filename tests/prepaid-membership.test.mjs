import test from "node:test";
import assert from "node:assert/strict";
import {TIER_CATALOG,BILLING_TERMS,membershipOffer,priceMatchesOffer,prepaidMonthlyWindows} from "../lib/prepaidMembership.mjs";
const amounts=[[900,2430,4590,8640],[1500,4050,7650,14400],[2500,6750,12750,24000],[3500,9450,17850,33600]];
test("approved cents for every tier and period",()=>{
  TIER_CATALOG.forEach((tier,i)=>BILLING_TERMS.forEach((term,j)=>{
    const offer=membershipOffer(tier.tier,term.months);
    assert.equal(offer.totalCents,amounts[i][j]);
    assert.equal(offer.messages,tier.messages);
    assert.equal(offer.savingsCents,tier.cents*term.months-amounts[i][j]);
  }));
  assert.equal(membershipOffer("unknown",3),null);
  assert.equal(membershipOffer("growth",2),null);
  assert.equal(membershipOffer("growth","3"),null);
});
const expected={"customerId":"cus_TestCustomer","subscriptionId":"sub_TestSubscription","priceId":"price_TestQuarter","tier":"growth","months":3,"live":false};
const sample={"id":"sub_TestSubscription","customer":"cus_TestCustomer","status":"active","livemode":false,"billing_cycle_anchor":1832954400,"items":{"has_more":false,"data":[{"quantity":1,"price":{"id":"price_TestQuarter","active":true,"livemode":false,"type":"recurring","currency":"usd","unit_amount":4050,"recurring":{"interval":"month","interval_count":3,"usage_type":"licensed"}},"current_period_start":1832954400,"current_period_end":1840730400}]}};
test("price verification binds amount, mode, interval, type, currency and licensed price",()=>{
  const price=sample.items.data[0].price;
  assert.equal(priceMatchesOffer(price,expected.priceId,"growth",3,false),true);
  for(const bad of [{...price,unit_amount:1500},{...price,livemode:true},{...price,active:false},{...price,currency:"eur"},{...price,recurring:{...price.recurring,interval_count:1}}])
    assert.equal(priceMatchesOffer(bad,expected.priceId,"growth",3,false),false);
});
test("three monthly wallets anchored to January 31, including leap February",()=>{
  const windows=prepaidMonthlyWindows(sample,expected);
  assert.equal(windows.length,3);
  assert.deepEqual(windows.map(w=>w.periodEnd),["2028-02-29T18:00:00.000Z","2028-03-31T18:00:00.000Z","2028-04-30T18:00:00.000Z"]);
  assert.ok(windows.every(w=>w.limitUses===200));
});
test("next quarter keeps original anchor even when previous quarter ends on April 30",()=>{
  const sub=structuredClone(sample);
  sub.items.data[0].current_period_start=Date.parse("2028-04-30T18:00:00Z")/1000;
  sub.items.data[0].current_period_end=Date.parse("2028-07-31T18:00:00Z")/1000;
  const windows=prepaidMonthlyWindows(sub,expected);
  assert.equal(windows[0].periodEnd,"2028-05-31T18:00:00.000Z");
  assert.equal(windows[2].periodEnd,"2028-07-31T18:00:00.000Z");
});
test("annual prepaid term generates exactly twelve monthly nonoverlapping wallets",()=>{
  const sub=structuredClone(sample);
  const exp={...expected,months:12,priceId:"price_Annual"};
  const item=sub.items.data[0];
  item.price={...item.price,id:exp.priceId,unit_amount:14400,recurring:{interval:"year",interval_count:1,usage_type:"licensed"}};
  item.current_period_end=Date.parse("2029-01-31T18:00:00Z")/1000;
  const windows=prepaidMonthlyWindows(sub,exp);
  assert.equal(windows.length,12);
  assert.equal(windows.at(-1).periodEnd,"2029-01-31T18:00:00.000Z");
  assert.ok(windows.every((w,i)=>!i||w.periodStart===windows[i-1].periodEnd));
});
test("fails closed on wrong identity, status, environment, quantity, dates, or ambiguous items",()=>{
  for(const bad of [{...sample,status:"trialing"},{...sample,customer:"cus_Other"},{...sample,livemode:true},{...sample,billing_cycle_anchor:Date.parse("2028-02-01T18:00:00Z")/1000},{...sample,items:{...sample.items,has_more:true}},{...sample,items:{...sample.items,data:[{...sample.items.data[0],quantity:2}]}},{...sample,current_period_start:sample.items.data[0].current_period_start,current_period_end:sample.items.data[0].current_period_end-60}])assert.equal(prepaidMonthlyWindows(bad,expected),null);
  assert.equal(prepaidMonthlyWindows(sample,{...expected,priceId:"price_Unknown"}),null);
});
