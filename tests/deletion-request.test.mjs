import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const origin="https://www.aicoachdir.com";
function harness({owner=false,verified=true,recent=true,session="sample"}={}){
 const calls=[];
 const server={
  auth:async()=>({userId:session,has:()=>recent}),
  currentUser:async()=>({id:"sample",primaryEmailAddressId:"a",emailAddresses:[{id:"a",emailAddress:"sample@example.invalid",verification:{status:verified?"verified":"unverified"}}]}),
  reverificationErrorResponse:()=>new Response(null,{status:403}),
  SITE_ORIGIN:origin,isDirectoryOwner:()=>owner,requestDeletion:async(...args)=>calls.push(args),
  membershipDb:()=>async (sql,id)=>calls.push([sql.join("?"),id])
 };
 const code=ts.transpileModule(read("app/api/account-deletion/route.ts"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const mod={};
 new Function("exports","require","process",code)(mod,()=>server,{env:{VERCEL_ENV:"production"}});
 return {calls,post:(extra={},site=origin)=>mod.POST(new Request(origin+"/api/account-deletion",{method:"POST",
 headers:{origin:site,"content-type":"application/json"},body:JSON.stringify({acknowledged:true,confirmation:"DELETE",action:"request",account:"sample",address:"sample@example.invalid",...extra})}))};
}
test("reject unverified, stale, signed-out and mismatched requests",async()=>{
 for(const options of [{verified:false},{recent:false},{session:null},{session:"other"}]){
  const h=harness(options);assert.equal((await h.post()).ok,false);assert.equal(h.calls.length,0);
 }
 const h=harness();
 for(const body of [{confirmation:""},{acknowledged:false},{account:"other"},{address:"other"},{action:"complete",ticket:"a".repeat(36)}])
   assert.equal((await h.post(body)).ok,false);
 assert.equal((await h.post({},"https://example.invalid")).ok,false);
 assert.equal(h.calls.length,0);
});
test("a verified request queues only the session account",async()=>{
 const h=harness();assert.ok((await h.post()).ok);
 assert.deepEqual(h.calls,[["sample","sample@example.invalid"]]);
 assert.match(read("lib/deletionRequests.ts"),/ON CONFLICT \(clerk_user_id\) DO NOTHING/);
});
test("owner completion removes only the specified ticket",async()=>{
 const h=harness({owner:true}),ticket="00000000-0000-4000-8000-000000000000";
 assert.ok((await h.post({action:"complete",ticket})).ok);
 assert.deepEqual(h.calls,[["DELETE FROM account_deletion_requests WHERE request_id=?::uuid",ticket]]);
});
