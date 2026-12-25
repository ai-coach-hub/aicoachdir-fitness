import test from 'node:test';
import assert from 'node:assert/strict';
import {restore,update,dayKey,coaches} from './plan.ts';
const today=dayKey(new Date(2026,11,24,23,59)),p=restore(null,today);
test('independent completion and undo for all four coaches',()=>{
 let current=p;
 for(let i=0;i<4;i++)current=update(current,i);
 assert.equal(current.done,15);
 assert.equal(update(current,1).done,13);
 assert.equal(p.done,0);
 assert.deepEqual(restore(JSON.stringify(current),today),current);
});
test('changing a task only clears that checkmark',()=>{
 const next=update(update(update(p,1),2),1,2);
 assert.equal(next.done,4);assert.equal(next.choices[1],2);
});
test('local midnight and damaged state reset safely',()=>{
 assert.deepEqual(restore('broken',today),p);
 const tomorrow=dayKey(new Date(2026,11,25,0,0));
 assert.equal(restore(JSON.stringify(update(p,0)),tomorrow).done,0);
 assert.deepEqual(restore(JSON.stringify({...p,choices:[3]}),today),p);
});
test('saved routes lead to tools rather than chats',()=>{
 assert.deepEqual(coaches.map(c=>c.saved),['/fitness/chat?view=workouts','/budgeting/launch?destination=tracker','/life?goals=1','/career#plan']);
 for(const c of coaches)assert.notEqual(c.saved,c.chat);
});
