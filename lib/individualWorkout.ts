type Row = Record<string, unknown>;

export function showWeight(exercise: Row, workout: Row = {}) {
  const name = String(exercise.name || exercise.title || exercise.exercise || "");
  const type = String(exercise.trackingType || "").replace(/_/g," ");
  const load = [exercise.weight, exercise.load].some(value =>
    typeof value === "number" ? value > 0 : typeof value === "string" && parseFloat(value) > 0);
  const unweighted = /\b(?:body[\s-]?weight|unweighted|no weights?|no equipment|calisthenics|bw)\b/i;
  const weighted = /\b(?:weighted|dumbbells?|barbells?|kettlebells?|cable|machine|leg press|smith|db|kb|bb|weighted vest|free weights?|plates?)\b|\d\s*(?:lbs?|kg)\b/i;
  if (weighted.test(name)) return true;
  if (unweighted.test(name)) return false;
  if (load || weighted.test(String(exercise.equipment || exercise.requiredEquipment || ""))) return true;
  if (unweighted.test(type) || unweighted.test(String(workout.title || workout.name || ""))) return false;
  if (/\b(?:push[ -]?ups?|pull[ -]?ups?|chin[ -]?ups?|lunges?|glute bridges?|dead bugs?|bird dogs?|planks?|sit[ -]?ups?|crunches|burpees?|jumping jacks?|mountain climbers?|air squats?|wall sits?|calf raises?|step[ -]?ups?)\b/i.test(name)) return false;
  return weighted.test(String(workout.title || "")) || /\b(?:weights?|load|weighted|strength|resistance)\b/i.test(type) ||
    /\b(?:bench press|deadlifts?|goblet squats?|curls?|rows?|overhead press|lat pulldowns?|chest press|back squats?)\b/i.test(name);
}

type Movement = {
  name: string; sets: number; trackingType: string; prescription: string;
  time?: string; reps?: string; cue: string;
};

// Derive the same tracker on read and on completion, without changing the saved source.
export function individualWorkout(raw: string) {
  const lines = raw.replace(/\r/g,"").split("\n").map(line =>
    line.replace(/[*_#]/g,"").trim().replace(/^(?:[-•–]|\d+[.)])\s+/,"")).filter(Boolean);
  const block = /^(warm[- ]?up|cool[- ]?down)\b/i;
  const first = lines.findIndex(line => block.test(line) || /^(?:strength work|main (?:work|set|block)|circuit)\b/i.test(line));
  const intro = lines.slice(0,first < 0 ? 2 : first);
  const heading = intro.find(line => line.length < 90 && !/[.!?:]$/.test(line) && !/^(?:perfect|here|great|sure|got it|okay|let['’]s|absolutely)\b/i.test(line) && !/\bsets?\b|\d\s*[x×]\s*\d/i.test(line));
  const title = heading || "Individual workout";
  const duration = (title + " " + intro.join(" ")).match(/\b(\d{1,3})[- ]?min(?:ute)?s?\b/i);
  const exercises: Movement[] = [];
  let current: Movement | undefined;
  let rounds = 1;
  const notes: string[] = [];
  for (const line of lines) {
    if (line === heading) continue;
    const phase = line.match(block);
    if (phase) {
      const time = line.match(/\d+(?:[–-]\d+)?\s*(?:mins?|minutes?|sec(?:onds?)?|s)\b/i)?.[0];
      current = {name:/^warm/i.test(line) ? "Warm-up" : "Cool-down", sets:1, trackingType:"time",
        time, prescription:time || "", cue:line.slice(phase[0].length).replace(time || "", "").replace(/^[\s:()–-]+/,"")};
      exercises.push(current);
      rounds = 1;
      continue;
    }
    if (/^(?:strength work|main (?:workout|work|set|block)|strength training|circuit|workout|conditioning|\d+ rounds?)\b/i.test(line) && !/\bsets?\b/i.test(line)) {
      rounds = Number(line.match(/(\d+)\s+rounds?/i)?.[1] || 1);
      current = undefined;
      continue;
    }
    const match = line.match(/^(.{2,90}?)(?:\s*[:–—-]\s*|\s+)(\d+.*)$/);
    if (match && !/^rest\b/i.test(line) && /(?:\bsets?\b|[x×]\s*\d|\breps?\b|\bper (?:leg|side)|\d\s*(?:s|secs?|seconds?|mins?|minutes?)\b)/i.test(match[2])) {
      const prescription = match[2];
      const sets = prescription.match(/^(\d+)\s*(?:sets?\s*)?(?:[x×]|of)\s*/i);
      const dose = prescription.slice(sets?.[0].length || 0).split(/[,;]|\s+rest\b/i)[0];
      const timed = /\d\s*(?:s|secs?|seconds?|minutes?|mins?)\b/i.test(dose);
      current = {name:match[1].trim(), sets:Number(sets?.[1] || rounds), prescription, cue:"",
        ...(timed ? {trackingType:"time",time:dose} : {trackingType:"reps", reps:dose})};
      exercises.push(current);
    } else if (/^(?:start conservative|if (?:any|you)|remember|stop if|note:)/i.test(line)) {
      notes.push(line);
    } else if (current) {
      current.cue = [current.cue,line].filter(Boolean).join(" ");
    }
  }
  const usable = exercises.some(row => !block.test(row.name)) && exercises.length <= 30;
  return {title, durationMinutes:duration ? Number(duration[1]) : undefined,
    exercises:usable ? exercises : [], notes:usable ? notes.join(" ") : raw};
}
