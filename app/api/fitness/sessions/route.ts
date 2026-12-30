import { currentUser } from "@clerk/nextjs/server";
import { canonicalMemberEmail } from "@/lib/memberIdentity";
import { memberHasFitnessAccess, membershipDb } from "@/lib/fitnessMembershipDb";
import { saveChatWorkout } from "@/lib/fitnessChatWorkoutDb";

function primaryEmailForUser(user: Awaited<ReturnType<typeof currentUser>>) {
  if (!user) return "";
  const primaryId = user.primaryEmailAddressId;
  const primary = user.emailAddresses.find((item) => item.id === primaryId);
  return canonicalMemberEmail(
    primary?.emailAddress || user.emailAddresses[0]?.emailAddress || "",
  );
}


async function member() {
  if (process.env.VERCEL_ENV === "preview") return null;
  const user = await currentUser();
  const email = primaryEmailForUser(user);
  return user && email && await memberHasFitnessAccess(email, user.id) ? user.id : null;
}

const headers = { "Cache-Control": "private, no-store" };
export async function GET() {
  const id = await member();
  if (!id) return Response.json({ok:false}, {status:403, headers});
  const sql = membershipDb();
  const workouts = await sql`
    SELECT fingerprint AS id, workout_text AS text, saved_at AS "savedAt"
    FROM public.fitness_chat_workouts WHERE member_id = ${id}
    ORDER BY saved_at DESC`;
  return Response.json({workouts}, {headers});
}

// Manual retries and recovery from older chats never enter the AI usage gate.
export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      request.headers.get("sec-fetch-site") === "cross-site")
    return Response.json({ok:false}, {status:400});
  const id = await member();
  if (!id) return Response.json({ok:false}, {status:403, headers});
  const body = await request.json().catch(() => null);
  if (typeof body?.text !== "string" || body.text.length > 24000)
    return Response.json({ok:false}, {status:400});
  const workout = await saveChatWorkout(id, body.text);
  if (!workout) return Response.json({ok:false}, {status:422});
  return Response.json({workout}, {headers});
}
