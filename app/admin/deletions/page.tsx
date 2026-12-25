import {currentUser} from "@clerk/nextjs/server";
import {notFound} from "next/navigation";
import {isDirectoryOwner} from "@/lib/ownerAccess";
import {membershipDb} from "@/lib/fitnessMembershipDb";
import Confirm from "../../delete-account/Confirm";

export const dynamic="force-dynamic";
export const metadata={robots:{index:false,follow:false},title:"Deletion requests"};
export default async function Deletions(){
  if(!isDirectoryOwner(await currentUser()))notFound();
  const sql=membershipDb();
  const rows=await sql`SELECT request_id,requested_at,r.clerk_user_id,verified_email,
    m.stripe_status, m.stripe_subscription_id
    FROM account_deletion_requests r LEFT JOIN fitness_memberships m
    ON m.clerk_user_id=r.clerk_user_id AND lower(m.email)=r.verified_email
    ORDER BY requested_at`;
  return <main className="signup-shell">
    <section className="login-config-card" style={{overflowWrap:"anywhere"}}>
      <a href="/admin">← Owner dashboard</a>
      <h1>Deletion requests ({rows.length})</h1>
      <p>Review daily. Complete each request within 30 days. Clearing a ticket only removes the request record.</p>
      <ol>
        <li>Match the verified email and Clerk ID. Resolve any mismatch before acting. For the owner, transfer administrative access first.</li>
        <li>Check Stripe and legacy billing directly. Stop recurring charges and confirm no pending renewal or checkout before removing access.</li>
        <li>Revoke coaching access, sessions and reminders. Remove linked records in both apps, including files, chat history, usage records, plans, budget months, device links, goals and progress. Check Pickaxe and other processors. Retain only required records.</li>
        <li>Delete the verified Clerk account. Confirm erasure, email the member and then clear the ticket.</li>
      </ol>
      {!rows.length&&<p>No requests waiting.</p>}
      {rows.map(row=><article key={row.request_id} style={{borderTop:"1px solid #685985",paddingBlock:16}}>
        <h2>{row.verified_email}</h2>
        <p>Received {new Date(row.requested_at).toISOString().slice(0,10)} UTC · Due {new Date(new Date(row.requested_at).getTime()+30*86400000).toISOString().slice(0,10)} UTC</p>
        <p>Clerk ID · {row.clerk_user_id}</p>
        <p>Last recorded billing · {row.stripe_status||"Check manually"} {row.stripe_subscription_id||""}</p>
        <Confirm ticket={row.request_id}/>
      </article>)}
    </section>
  </main>
}
