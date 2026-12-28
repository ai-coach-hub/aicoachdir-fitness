import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import ts from "typescript";
const source=readFileSync(new URL("../app/api/offline-tools/route.ts",import.meta.url),"utf8");
const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const origin="https://www.aicoachdir.com";
const user={id:"demo",primaryEmailAddressId:"1",emailAddresses:[{id:"1",emailAddress:"sample@example.test",verification:{status:"verified"}}]};
const owner=createHash("sha256").update(JSON.stringify([user.id,"sample@example.test"])).digest("hex");
function fixture(){
  const log=[],events=[],exports={};
  const sql=async(strings,...args)=>{
    const q=strings.join("?");
    if(q.includes("neon.branch_id"))return [{branch:"br-sparkling-glitter-aucpz59d"}];
    log.push({q,args});
    if(q.startsWith("UPDATE budget")||q.startsWith("INSERT INTO career"))return [{version:1}];
    return [];
  };
  const deps={currentUser:async()=>user,memberHasFitnessAccess:async()=>true,membershipDb:()=>sql,
    careerTester:async()=>user,lifeTester:async()=>user.id,listLifeGoals:async()=>[{text:"Sample"}],
    createHash,uuid:x=>typeof x==="string"&&x.length===36,
    GET:async()=>Response.json({ok:true,plan:{planId:"p",weekSchedule:[{date:"2026-12-22",workoutId:"w"}],workouts:{w:{title:"Run"}}},historyEntries:[]}),
    POST:async r=>{events.push(await r.json());return Response.json({ok:true})}};
  new Function("exports","require","process",code)(exports,()=>deps,{env:{VERCEL_ENV:"production"}});
  const send=(op,host=origin)=>exports.POST(new Request(origin+"/api/offline-tools",{method:"POST",headers:{origin:host,"Content-Type":"application/json"},body:JSON.stringify({token:randomUUID(),owner,...op})}));
  return {send,log,events,deps};
}
test("rejects other origins, other accounts, expired memberships and disabled coaches",async()=>{
  const {send,log,deps}=fixture();
  assert.equal((await send({type:"read"},"https://example.org")).status,403);
  assert.equal((await send({type:"expense",owner:"other"})).status,403);
  deps.lifeTester=async()=>null;
  assert.equal((await send({type:"goal",text:"example"})).status,403);
  deps.memberHasFitnessAccess=async()=>false;
  assert.equal((await send({type:"read"})).status,403);
  assert.equal(log.length,0);
});
test("routes saved-tool writes without sending chat",async()=>{
  const {send,events,log}=fixture();
  const snapshot=await (await send({type:"read",owner:null})).json();
  assert.equal(snapshot.owner,owner);
  const op={type:"workout",workoutId:"w",date:"2026-12-22",zone:"UTC",planId:"p",title:"Run",minutes:12};
  assert.equal((await send({...op,planId:"old"})).status,409);
  assert.equal((await send(op)).status,200);
  assert.equal(events.length,1);assert.equal(events[0].action,"complete_workout");
  assert.equal((await send({type:"expense",date:op.date,itemId:"i",cents:1250,note:"sample"})).status,200);
  assert.equal((await send({type:"goal",text:"practice"})).status,200);
  assert.equal((await send({type:"score",score:25,key:snapshot.life[0].key,version:1})).status,409);
  assert.equal((await send({type:"career",id:randomUUID(),title:"Practice",kind:"action",completed:false})).status,200);
  assert.ok(log.some(x=>x.q.includes("NOT EXISTS")&&x.q.includes("version=version+1")));
  assert.ok(log.some(x=>x.q.includes("life_chat_messages")&&x.q.includes("ON CONFLICT DO NOTHING")));
});
