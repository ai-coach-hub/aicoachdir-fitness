import {ownsFitnessThread} from "@/lib/fitnessHistoryProof";
import {currentUser} from "@clerk/nextjs/server";
import {lifeTester} from "@/lib/lifeCoachAccess";
import {lifeChatDatabase} from "@/lib/lifeCoachStore";
import {careerTester} from "@/lib/careerCoachAccess";
import {careerDb,reply,sameOrigin,uuid} from "@/lib/careerCoachStore";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import {GET as fitnessHistory} from "../fitness/chat/history/route";

export async function PATCH(request:Request) {
 if(!sameOrigin(request)||request.headers.get("content-type")!=="application/json")return reply({ok:false},403);
 try {
  const body=await request.json();
  const coach=body?.coach;
  if(!["life","career","fitness"].includes(coach))return reply({ok:false},400);
  const owner=coach==="life"?await lifeTester():coach==="career"?(await careerTester())?.id:(await currentUser())?.id;
  if(!owner)return reply({ok:false},403);
  const sql=coach==="life"?await lifeChatDatabase():coach==="career"?await careerDb():membershipDb();
  const {action,id,title,term,confirmed}=body;
  if(action==="search" && typeof term==="string" && term.trim() && term.length<=80 && coach!=="fitness"){
    const q=term.toLowerCase();
    const hits=coach==="life"?
      await sql`SELECT DISTINCT conversation_id AS id FROM life_chat_messages WHERE member_id=${owner} AND strpos(lower(body),${q})>0`:
      await sql`SELECT DISTINCT thread_id AS id FROM career_chat_turns WHERE member_id=${owner} AND
        (strpos(lower(question),${q})>0 OR strpos(lower(answer),${q})>0)`;
    return reply({ids:hits.map(r=>String(r.id))});
  }
  if(typeof id!=="string"||!id.trim()||id.length>256||!["rename","archive","restore","delete"].includes(action)||
    (action==="delete"&&confirmed!==true)||
    (action==="rename"&&(typeof title!=="string"||!title.trim()||title.length>100)))return reply({ok:false},400);
  if(coach==="fitness"){
    if(!ownsFitnessThread(owner,id,body.proof)){
    const response=await fitnessHistory();
    if(!response.ok||!(await response.json()).threads.some((t:{id:string})=>t.id===id))return reply({ok:false},404);
    }
  }else if(coach==="career"&&!uuid(id))return reply({ok:false},400);
  else if(action!=="delete"){
    const owned=coach==="life"?await sql`SELECT 1 FROM life_chat_threads WHERE member_id=${owner} AND id=${id}`:
      await sql`SELECT 1 FROM career_chat_turns WHERE member_id=${owner} AND thread_id=${id}::uuid LIMIT 1`;
    if(!owned.length)return reply({ok:false},404);
  }
  if(action==="delete" && coach!=="fitness"){
    const deleted=coach==="career"?
      await sql`WITH clean AS (DELETE FROM coach_chat_settings WHERE coach='career' AND owner_id=${owner} AND thread_id=${id})
        DELETE FROM career_chat_turns WHERE member_id=${owner} AND thread_id=${id}::uuid
        AND NOT EXISTS(SELECT 1 FROM career_chat_turns WHERE member_id=${owner} AND thread_id=${id}::uuid AND status='reserved') RETURNING request_id`:
      await sql`WITH kept AS (
        INSERT INTO life_preserved_goals(member_id,source_message_id,goal,created_at)
        SELECT member_id,id,left(regexp_replace(trim(body),'[[:space:]]+',' ','g'),450),created_at
        FROM life_chat_messages WHERE member_id=${owner} AND conversation_id=${id} AND role='user'
          AND lower(body) ~ '(my goal|my priority|i want to|i plan to|i aim to|i would like)'
          AND lower(body) !~ '(what|which) (was|is|were|are) my (goal|priority)'
        ON CONFLICT DO NOTHING
      ), clean AS (DELETE FROM coach_chat_settings WHERE coach='life' AND owner_id=${owner} AND thread_id=${id})
      DELETE FROM life_chat_threads WHERE member_id=${owner} AND id=${id} RETURNING id`;
    return reply({ok:deleted.length>0},deleted.length?200:404);
  }
  const rows=await sql`INSERT INTO coach_chat_settings(coach,owner_id,thread_id,custom_title,archived,removed)
    VALUES(${coach},${owner},${id},${action==="rename"?title.trim():null},${action==="archive"},${action==="delete"})
    ON CONFLICT(coach,owner_id,thread_id) DO UPDATE SET
      custom_title=CASE WHEN EXCLUDED.removed THEN NULL ELSE coalesce(EXCLUDED.custom_title,coach_chat_settings.custom_title) END,
      archived=CASE WHEN EXCLUDED.custom_title IS NOT NULL THEN coach_chat_settings.archived ELSE EXCLUDED.archived END,
      removed=EXCLUDED.removed
    WHERE NOT coach_chat_settings.removed RETURNING thread_id`;
  return reply({ok:!!rows.length},rows.length?200:409);

 }catch{return reply({ok:false},503)}
}
