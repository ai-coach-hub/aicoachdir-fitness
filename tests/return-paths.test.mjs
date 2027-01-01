import {test} from "node:test";
import assert from "node:assert/strict";
import {place,destinations,visits,prefix,remember} from "../lib/returnPaths.ts";
test("all coach and tool shortcuts round trip without arbitrary destinations",()=>{
 for(const [key,[,,href]] of Object.entries(destinations)){
  assert.equal(place(new URL(href,"https://www.aicoachdir.com")),key);
 }
 assert.equal(place(new URL("https://www.aicoachdir.com/dashboard")),null);
 assert.equal(place(new URL("https://www.aicoachdir.com/life"),true),"goals");
});
test("visits reject untrusted links, extra fields, duplicate coaches and stale entries",()=>{
 const at=Date.now();
 const data=[{key:"fitness",at:at-1000},{key:"workout",at,privateText:"example"},{key:"__proto__",at},{key:"https://example.org",at},{key:"tracker",at:at-30*86400000}];
 assert.deepEqual(visits(JSON.stringify(data),at),[{key:"workout",at}]);
 assert.deepEqual(visits("bad data"),[]);
});
test("recent destinations are account scoped and turning them off prevents collection",()=>{
 const db=new Map();
 const previous=Object.getOwnPropertyDescriptor(globalThis,"localStorage");
 Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}});
 try{
  remember("a","goals");remember("b","tracker");
  db.set(prefix("b")+"off","yes");remember("b","practice");
  assert.deepEqual(visits(db.get(prefix("a")+"recent")).map(x=>x.key),["goals"]);
  assert.deepEqual(visits(db.get(prefix("b")+"recent")).map(x=>x.key),["tracker"]);
 }finally{if(previous)Object.defineProperty(globalThis,"localStorage",previous);else delete globalThis.localStorage}
});
