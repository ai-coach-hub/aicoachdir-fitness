import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const code=readFileSync(new URL("../lib/welcomeEligibility.ts",import.meta.url),"utf8");
const exports={};
new Function("exports",ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)(exports);
const cutoff=Date.parse("2026-12-28T20:43:13Z")/1000, now=(cutoff+10)*1000;
const email="former@example.invalid";
const customer={id:"cus_A",email,livemode:true,balance:0};
const sub={id:"sub_A",customer:"cus_A",livemode:true,status:"canceled",ended_at:cutoff};
const invoice={customer:"cus_A",livemode:true,parent:{subscription_details:{subscription:"sub_A"}},status:"paid",amount_paid:900};
function check(overrides={}){
  const rows={customers:[customer],subscriptions:[sub],invoices:[invoice],...overrides};
  return exports.welcomeEnd(async path=>{
    const url=new URL(path,"https://example.invalid");
    const key=url.pathname.slice(1);
    if(url.searchParams.get("customer")==="cus_B")return {data:key==="subscriptions"?[{...sub,id:"sub_B",customer:"cus_B",status:"active"}]:[],has_more:false};
    return {data:rows[key],has_more:false};
  },email,"cus_A","sub_A",now);
}
test("eligible immediately for a paid membership ended before the frozen cutoff",async()=>{
  assert.equal(await check(),new Date(cutoff*1000).toISOString());
  assert.ok(await check({invoices:[{...invoice,parent:null,subscription:"sub_A"}]}));
});
for(const [label,changes] of Object.entries({
  afterCutoff:{subscriptions:[{...sub,ended_at:cutoff+1}]},
  outstandingInvoice:{invoices:[invoice,{...invoice,status:"open",amount_remaining:900}]},
  debt:{customers:[{...customer,balance:1}]},
  canceledWithoutPayment:{invoices:[{...invoice,amount_paid:0}]},
  otherAccount:{customers:[customer,{...customer,id:"cus_B"}]},
  newerMembership:{subscriptions:[sub,{...sub,id:"sub_B",ended_at:cutoff+1}]},
  wrongOwner:{customers:[{...customer,email:"other@example.invalid"}]},
  missingEnd:{subscriptions:[{...sub,ended_at:null}]},
  ...Object.fromEntries(["active","paused","trialing","past_due","unpaid","incomplete"].map(status=>[status,{subscriptions:[{...sub,status}]}]))
}))test("exclude "+label,async()=>assert.equal(await check(changes),null));
