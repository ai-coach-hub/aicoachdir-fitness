import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {coaches,ids,validEndpoint,validRules,validZone} from "../lib/reminderRules.ts";
test("each coach can have a separate local schedule, all-off uses deletion",()=>{
  const rules=ids.map((coach,i)=>({coach,days:coach==="weekly"?[0]:[i,6],time:coaches[coach].time}));
  assert.equal(ids.filter(id=>id!=="weekly").length,4);
  assert.equal(coaches.weekly.path,"/progress");
  assert.ok(!validRules([{coach:"weekly",days:[1],time:"19:00"}]));
  assert.ok(validRules(rules));
  assert.ok(!validRules([]));
  assert.ok(!validRules([rules[0],rules[0]]));
  for(const invalid of [{days:[]},{days:[0,7]},{days:[0,0]},{time:"24:00"},{coach:"other"}])
    assert.ok(!validRules([{...rules[0],...invalid}]));
  assert.ok(validZone("America/Chicago"));
  assert.ok(!validZone("unknown"));
});
test("only secure browser push providers",()=>{
  for(const host of ["web.push.apple.com","fcm.googleapis.com","updates.push.services.mozilla.com"])
    assert.ok(validEndpoint("https://"+host+"/example"));
  for(const endpoint of ["http://web.push.apple.com/example","https://localhost/x","https://fcm.googleapis.com.other.example/x","https://host@web.push.apple.com/x"])
    assert.ok(!validEndpoint(endpoint));
});
test("all four notification taps go to their own coach and cannot open other sites",async()=>{
  const handlers={};let displayed,opened;
  const self={location:{origin:"https://www.aicoachdir.com"},addEventListener:(name,fn)=>{handlers[name]=fn},
    registration:{showNotification:(title,opts)=>{displayed=opts}},
    clients:{openWindow:url=>{opened=url}}};
  vm.runInNewContext(readFileSync(new URL("../public/reminder-worker.js",import.meta.url),"utf8"),{self,URL});
  for(const coach of ids){
    handlers.push({data:{json:()=>({...coaches[coach],coach})},waitUntil(){}});
    handlers.notificationclick({notification:{...displayed,close(){}},waitUntil(){}});
    assert.equal(opened,self.location.origin+coaches[coach].path);
  }
  opened=null;
  handlers.notificationclick({notification:{data:{path:"https://example.org"},close(){}},waitUntil(){}});
  assert.equal(opened,null);
});
