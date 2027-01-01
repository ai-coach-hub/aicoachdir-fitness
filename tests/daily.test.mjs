import test from "node:test";
import assert from "node:assert/strict";
import {validate,lifePattern,budgetFocus,compactWorkouts,tailoredQuestions,prepWeek,keys,choices} from "../lib/daily.ts";
test("coach profiles require a positive pace and explicit sharing choice",()=>{
 for(const c of keys){
  const profile={goal:"test",style:"Supportive",limits:"",pace:2,focus:choices[c][0],share:false};
  assert.ok(validate(c,true,profile));
  for(const patch of [{pace:0},{pace:8},{share:"false"},{member_id:"another"},{goal:"x".repeat(121)}])assert.equal(validate(c,true,{...profile,...patch}),false);
 }
});
test("life signals stay separate from fitness and budgeting",()=>{
 const d={step:"test",done:false,barrier:"Time",mood:"Good",energy:"Low",recovery:"",evening:""};
 assert.ok(validate("life",false,d));
 for(const c of ["fitness","budget","career"])assert.ok(!validate(c,false,d));
 assert.equal(lifePattern([{details:d}]),"");
 assert.match(lifePattern([{details:d},{details:d}]),/two-minute/);
});
test("budget math uses cents and rolls once without altering expenses",()=>{
 const b={groups:[{items:[{id:"one",name:"Food",planned:100,rolloverAdjustment:-5.01}]}],expenses:[{itemId:"one",amount:95}]};
 const frozen=JSON.stringify(b);
 const x=budgetFocus(b,"2028-02-29");
 assert.match(x.stat,/1 days? including/);
 assert.match(x.notes[0],/\$0.01 beyond/);
 assert.equal(JSON.stringify(b),frozen);
 b.groups[0].items[0].rolloverAdjustment=10;
 assert.match(budgetFocus(b,"2027-01-01").stat,/\$15.00 left/);
});
test("fitness snapshot drops private notes and deleted records",()=>{
 const w={completedAt:"2026-12-31T23:30:00Z",notes:"private",exercises:[{sets:[{reps:12},{}]}]};
 const data=compactWorkouts(null,[w,{...w,deleted:true}]);
 assert.equal(data.sessions.length,1);assert.equal(data.sessions[0].sets,1);assert.ok(!JSON.stringify(data).includes("private"));
});
test("job practice remains bounded and produces seven preparation steps",()=>{
 const questions=tailoredQuestions("Manage a department. Lead ten people. Develop onboarding. Build a program. Hire new staff. Plan a meeting.");
 assert.equal(questions.length,15);assert.ok(questions[0].includes("Manage a department"));
 assert.equal(prepWeek("Manager",[],[],questions[0]).length,7);
});
