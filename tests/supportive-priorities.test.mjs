import {test} from "node:test";
import assert from "node:assert/strict";
import {reviews,keys,validLink,validate,smallStep,suggestion,connected,events,budgetFocus} from "../lib/daily.ts";
const day="2027-01-01";
const sample=(slot,step,done=false,tomorrow=false)=>({slot,details:{step,done,tomorrow,energy:"",mood:"",recovery:"",evening:"",barrier:"None"}});
test("periods cross January without counting pauses, future days, empty check-ins or reschedules",()=>{
 const rows=[sample(day,"call",true),sample("2026-12-31","send",true),sample("2026-12-30","Skip today"),sample("2026-12-29","move",false,true),sample("2026-12-28",""),sample("2026-12-27","walk"),sample("2027-01-02","later",true)];
 const [d,w,m,q,y]=reviews(day,rows);
 assert.deepEqual(d,{start:day,planned:1,done:1,previous:1,previousPlanned:1});
 assert.deepEqual(w,{start:"2026-12-28",planned:2,done:2,previous:0,previousPlanned:1});
 for(const r of [m,q,y])assert.deepEqual(r,{start:day,planned:1,done:1,previous:1,previousPlanned:2});
 assert.equal(reviews("2028-04-01",[sample("2028-02-29","read",true)])[3].previous,1);
});
for(const coach of keys)test(coach+" respects chosen pace, pauses and carryover",()=>{
 const card={coach,log:[],title:"regular",profile:{details:{support:"Balanced"}}};
 assert.equal(suggestion(card,day),"regular");
 const tiny=smallStep(card,day);
 card.log=[sample("2026-12-31",tiny,true),sample("2026-12-30",tiny,true)];
 assert.equal(suggestion(card,day),tiny);
 card.profile.details.support="On my own";
 assert.equal(suggestion(card,day),"");
 card.log=[sample("2026-12-31","personal step",false,true)];
 assert.equal(suggestion(card,day),"personal step");
 assert.equal(suggestion(card,"2027-01-02"),"");
 assert.equal(validate(coach,false,card.log[0].details),true);
 assert.equal(validate(coach,false,{...card.log[0].details,done:true}),false);
 assert.equal(validate(coach,false,{...card.log[0].details,link:{}}),false);
});
test("recovery takes precedence over an earlier fitness plan",()=>{
 const today=sample(day,"");today.details.recovery="Pain";
 assert.equal(suggestion({coach:"fitness",title:"pause",log:[today,sample("2026-12-31","run",false,true)]},day),"pause");
});
test("coordination has explicit recipients, finite labels, no raw data and expires",()=>{
 for(const coach of keys)for(const event of events){
  const to=keys.filter(k=>k!==coach),link={event,to,expires:100};
  const source={coach,profile:{details:{link,goal:"private"}}};
  assert.equal(validLink(coach,keys,link),true);
  for(const bad of [[],[coach],[to[0],to[0]],["stranger"]])assert.equal(validLink(coach,keys,{...link,to:bad}),false);
  assert.equal(validLink(coach,keys,{...link,event:"raw text"}),false);
  assert.equal(validLink(coach,[coach],link),false);
  assert.deepEqual(connected([source],coach,90),[]);
  for(const target of to){
   const [entry]=connected([source],target,90);
   assert.ok(entry.idea);assert.ok(!JSON.stringify(entry).includes("private"));
   assert.deepEqual(connected([source],target,100),[]);
   assert.deepEqual(connected([],target,90),[]);
  }
 }
});
test("budget estimates use rollover, distinct dates and variable categories only",()=>{
 const item={id:"a",name:"Groceries",planned:290,rolloverAdjustment:10};
 const budget={groups:[{items:[item]}],expenses:[1,2,3].map(i=>({amount:40,date:"2027-01-0"+i,itemId:"a"}))};
 const estimate=()=>budgetFocus(budget,"2027-01-10").notes.join(" ");
 assert.match(estimate(),/\$72.00 beyond/);
 item.name="Rent";assert.doesNotMatch(estimate(),/could finish/);
 item.name="Groceries";budget.expenses[2].date="2027-01-02";assert.doesNotMatch(estimate(),/could finish/);
});
