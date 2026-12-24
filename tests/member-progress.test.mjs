import test from "node:test";
import assert from "node:assert/strict";
import {workoutDays,streak,monday,dateInZone,monthKeys,summarizeBudget} from "../lib/progress.ts";
test("local weeks cross the year and ignore deleted workouts and duplicate days",()=>{
 const days=workoutDays([{completedAt:"2027-01-04T02:00:00Z"},{completedAt:"2027-01-04T18:00:00Z",deleted:true}],"America/Chicago");
 assert.deepEqual(days,["2027-01-03"]);
 assert.equal(monday(days[0]),"2026-12-28");
 assert.equal(streak([...days,...days,"2026-12-27"],"2027-01-04",true),2);
 assert.equal(streak(["2026-12-31","2027-01-01","2027-01-01"],"2027-01-02"),2);
 assert.equal(streak(days,"2027-01-05"),0);
 assert.equal(dateInZone("America/Chicago",new Date("2026-03-08T05:00Z")),"2026-03-07");
});
test("month comparisons use cents, rollover, and 80% inclusive alerts",()=>{
 assert.deepEqual(monthKeys("2027-01-10"),["2027-01","2026-12","2026-11"]);
 const summary=summarizeBudget("2026-12",{groups:[{items:[{id:"food",name:"Food",planned:110,rolloverAdjustment:-10},{id:"rent",name:"Rent",planned:100,rolloverAdjustment:10}]}],
  expenses:[{amount:72.58,itemId:"food",date:"2026-12-23"},{amount:7.42,itemId:"food",date:"2026-12-23"},{amount:80,itemId:"rent",date:"2026-12-24"}]});
 assert.equal(summary.spent,16000);
 assert.equal(summary.days["2026-12-23"],8000);
 assert.deepEqual(summary.alerts,[{name:"Food",spent:8000,available:10000}]);
});
