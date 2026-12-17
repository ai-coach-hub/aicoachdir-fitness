import { neon } from '@neondatabase/serverless';
import { careerLive, careerPreviewEnabled } from './careerCoachAccess';
export const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export async function careerDb() {
  if(careerLive()){
    const url=process.env.STORAGE_URL||process.env.DATABASE_URL||process.env.POSTGRES_URL;
    if(!url)throw Error('Career storage unavailable');
    const db=neon(url);
    const result=await db`SELECT current_setting('neon.branch_id', true) AS branch_id`;
    if(result[0]?.branch_id!=='br-sparkling-glitter-aucpz59d')throw Error('Career storage mismatch');
    return db;
  }
  if (!careerPreviewEnabled()) throw Error('Preview disabled');
  const url = process.env.CAREER_PREVIEW_DATABASE_URL;
  const expected = process.env.CAREER_PREVIEW_NEON_BRANCH_ID;
  if (!url || !expected || !/^br-[a-z0-9-]+$/.test(expected)) throw Error('Preview storage not configured');
  const sql = neon(url);
  const rows = await sql`SELECT current_setting('neon.branch_id', true) AS branch_id`;
  if (rows[0]?.branch_id !== expected || expected === 'br-sparkling-glitter-aucpz59d' || expected === 'br-autumn-breeze-auw38rgr') throw Error('Preview branch mismatch');
  return sql;
}
export const reply = (data: unknown, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'no-store'}});
export function sameOrigin(request: Request) {
  return request.headers.get('origin') === new URL(request.url).origin;
}
export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
