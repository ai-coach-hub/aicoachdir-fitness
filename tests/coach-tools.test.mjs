import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
async function source(name){
 const js=stripTypeScriptTypes(readFileSync(new URL("../lib/"+name+".ts",import.meta.url),"utf8"));
 return import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
}
const {validFields,review,coverage}=await source("coachTools");
const {shift,streak,monday,dateInZone}=await source("progress");
test("invalid journal records are refused",()=>{
 for(const kind of ["constructor","__proto__","resume","interview","daily","reflection","plan","practice"])assert.equal(validFields(kind,{}),false);
 assert.equal(validFields("daily",{win:"a",next:"b",owner:"other"}),false);
 assert.equal(validFields("resume",{title:"v1",text:"a".repeat(18001)}),false);
 assert.equal(validFields("resume",{title:"v1",text:"portfolio"}),true);
 assert.equal(validFields("interview",{role:"Role",date:"2027-02-29",next:"visit"}),false);
 assert.equal(validFields("interview",{role:"Role",date:"2028-02-29",next:"visit"}),true);
 const plan={title:"test",first:"one",second:"two",third:"three",done:"101"};
 assert.ok(validFields("plan",plan));assert.ok(!validFields("plan",{...plan,done:"1111"}));
});
test("local dates, Monday boundary, streaks and milestones",()=>{
 assert.equal(dateInZone("America/Chicago",new Date("2027-01-01T04:00Z")),"2026-12-31");
 assert.equal(monday("2027-01-03"),"2026-12-28");
 assert.equal(shift("2026-12-31",90),"2027-03-31");
 assert.equal(streak(["2026-12-30","2026-12-31","2026-12-31"],"2027-01-01"),2);
});
test("keyword comparison counts unique whole words",()=>{
 assert.deepEqual(coverage("Required SQL, sales and sales. Coaching","NoSQL and SALES"),{total:3,matched:["sales"],missing:["sql","coaching"]});
 assert.equal(coverage("","").total,0);
});
test("structural cues are scored separately",()=>{
 assert.equal(review("Maybe").score,0);
 assert.equal(review("I led recruiting").score,25);
 assert.equal(review("During hiring our goal was speed. I led training and reduced delays.").score,100);
});
