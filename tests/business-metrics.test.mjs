import test from "node:test";
import assert from "node:assert/strict";
import {monthlyCents,summarizeSubscriptions} from "../lib/businessMetrics.ts";
const now=1800000000,day=86400;
const sub={livemode:true,start_date:now-60*day,status:"active",items:{has_more:false,data:[{quantity:1,price:{currency:"usd",unit_amount:4050,recurring:{usage_type:"licensed",interval:"month",interval_count:3}}}]}};
test("Normalize prepaid and annual prices, exclude canceled and test subscriptions",()=>{
 const annual=structuredClone(sub);
 annual.items.data[0].price.recurring={usage_type:"licensed",interval:"year",interval_count:1};
 annual.items.data[0].price.unit_amount=12000;
 assert.equal(monthlyCents(annual),1000);
 const result=summarizeSubscriptions([sub,{...sub,livemode:false},{...sub,status:"canceled",ended_at:now-day},{...annual,start_date:now-day,cancel_at_period_end:true}],now);
 assert.deepEqual(result,{active:2,canceled:1,ending:1,cents:2350,eligible:2,retained:1});
});
test("Withhold incomplete amounts instead of treating them as zero",()=>{
 assert.equal(monthlyCents({...sub,items:{has_more:true,data:[]}}),null);
});
