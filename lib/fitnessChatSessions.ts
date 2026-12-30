type Turn = { role: "user" | "assistant"; text: string };

export const directSave = (text: string) =>
  /^(?:yes[, ]+)?(?:please\s+)?save (?:it|this|that|(?:this |that |the )?workout)(?: (?:to|in) my workouts)?(?:,? please)?[.! ]*$/i.test(text.trim());

export const skipWorkout = (text: string) =>
  /\b(?:do not|don['’]?t|never|do n't)\s+(?:auto[ -]?)?save\b|\bwithout saving\b|\b(?:only|just) (?:show|preview)\b|\bpreview only\b/i.test(text);

export function sessionText(raw: string) {
  const text = raw.replace(/\r/g,"").replace(/\*\*|__/g,"").replace(/^#{1,6}\s+/gm,"")
    .replace(/(?:^|\n|[.!] +)(?:would you like|do you want|want me|shall i|should i)[^\n?]{0,110}\bsave\b[^\n?]*\?\s*$/i,"").trim();
  if (text.length < 40 || text.length > 24000 ||
      /PLAN_START::|FINAL_DELIVERY|APPLICATION (?:COACHING|FIRST-PASS)|\b(?:this week|next week)['’]s schedule\b/i.test(text)) return "";
  const lines = text.split("\n");
  const doses = lines.filter(line => /\b\d+\s*(?:x|×|sets?|reps?|s\b|secs?|seconds?|mins?|minutes?|rounds?|each|per side)\b|\b\d+\s*[x×]\s*\d/i.test(line));
  const warming = /\bwarm[ -]?up\b/i.test(text);
  const cooling = /\bcool[ -]?down\b/i.test(text);
  const structure = /\b(?:workout|circuit|rounds?|main (?:set|work|block)|strength|intervals?|training|session)\b/i.test(text);
  const steps = lines.filter(line => /^\s*(?:[-*•]|\d+[.)])\s+\S/.test(line));
  return (warming && cooling && doses.length >= 2 && (steps.length >= 2 || doses.length >= 3)) ||
    (structure && doses.length >= 3 && (steps.length >= 2 || warming || cooling)) ||
    (structure && steps.length >= 3 && /\b\d+\s+rounds?\b/i.test(text))
    ? text : "";
}

export function sessionsFromChat(turns: Turn[]) {
  const results: string[] = [];
  let excluded = false;
  let question = "";
  let last = "";
  for (const turn of turns) {
    if (turn.role === "user") {
      question = turn.text;
      if (skipWorkout(question)) excluded = true;
      else if (directSave(question)) {
        excluded = false;
        if (last) results.push(last);
      }
      continue;
    }
    if (!question || /attached photo|member-attached file|(?:show|list|what|view).{0,50}(?:saved|current|existing|my workouts)/i.test(question)) continue;
    const workout = sessionText(turn.text);
    if (workout) {
      last = workout;
      if (!excluded) results.push(workout);
    }
  }
  return Array.from(new Set(results.reverse()));
}
