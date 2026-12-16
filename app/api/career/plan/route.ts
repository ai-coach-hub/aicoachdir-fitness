import { careerTester } from '@/lib/careerCoachAccess';
import { careerDb, reply, sameOrigin, uuid, validDate } from '@/lib/careerCoachStore';
export const dynamic = 'force-dynamic';
export async function GET() {
  const member = await careerTester();
  if (!member) return reply({error:'Private preview access required.'},403);
  try {
    const sql = await careerDb();
    const items = await sql`SELECT id,title,kind,target_date::text AS target_date,completed FROM career_plan_items WHERE member_id=${member.id} ORDER BY updated_at DESC LIMIT 100`;
    return reply({items});
  } catch { return reply({error:'Career plan unavailable.'},503); }
}
export async function POST(request: Request) {
  const member = await careerTester();
  if (!member || !sameOrigin(request)) return reply({error:'Private preview access required.'},403);
  try {
    const body = await request.json();
    if (!body || !uuid(body.id)) return reply({error:'Invalid plan item.'},400);
    const sql = await careerDb();
    if (body.remove === true) {
      await sql`DELETE FROM career_plan_items WHERE member_id=${member.id} AND id=${body.id}::uuid`;
      return reply({ok:true});
    }
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 500 || !['goal','action'].includes(body.kind) || typeof body.completed !== 'boolean' || (body.target_date !== null && !validDate(body.target_date))) return reply({error:'Invalid plan item.'},400);
    await sql`INSERT INTO career_plan_items(member_id,id,title,kind,target_date,completed) VALUES(${member.id},${body.id}::uuid,${title},${body.kind},${body.target_date}::date,${body.completed}) ON CONFLICT(member_id,id) DO UPDATE SET title=excluded.title,kind=excluded.kind,target_date=excluded.target_date,completed=excluded.completed,updated_at=now()`;
    return reply({ok:true});
  } catch { return reply({error:'Career plan could not be saved.'},503); }
}
