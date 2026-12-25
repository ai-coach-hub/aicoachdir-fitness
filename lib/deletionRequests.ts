import "server-only";
import {membershipDb} from "@/lib/fitnessMembershipDb";

export async function pendingDeletion(id:string){
  const sql=membershipDb();
  const [row]=await sql`SELECT request_id FROM account_deletion_requests WHERE clerk_user_id=${id}`;
  return Boolean(row);
}
export async function requestDeletion(id:string,email:string){
  const sql=membershipDb();
  await sql`INSERT INTO account_deletion_requests (clerk_user_id,verified_email)
    VALUES (${id},${email}) ON CONFLICT (clerk_user_id) DO NOTHING`;
}
export async function pendingCount(){
  try{
    const sql=membershipDb();
    const [row]=await sql`SELECT count(*)::int AS total FROM account_deletion_requests`;
    return Number(row.total);
  }catch{return null}
}
