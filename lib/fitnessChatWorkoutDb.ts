import { createHash } from "node:crypto";
import { membershipDb } from "@/lib/fitnessMembershipDb";
import { sessionText } from "@/lib/fitnessChatSessions";

export async function saveChatWorkout(member: string, raw: string) {
  const workout = sessionText(raw);
  if (!workout || !member || process.env.VERCEL_ENV === "preview") return null;
  const key = createHash("sha256").update(workout.replace(/\s+/g, " ")).digest("hex");
  const sql = membershipDb();
  const [row] = await sql`
    INSERT INTO public.fitness_chat_workouts (member_id, fingerprint, workout_text)
    VALUES (${member}, ${key}, ${workout})
    ON CONFLICT (member_id, fingerprint) DO UPDATE
    SET fingerprint = EXCLUDED.fingerprint
    RETURNING workout_text AS text, saved_at AS "savedAt", fingerprint AS id`;
  if (!row || row.id !== key) throw new Error("Workout save unverified");
  return row;
}
