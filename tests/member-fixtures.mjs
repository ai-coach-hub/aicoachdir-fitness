import * as individual from "../lib/individualWorkout.ts";
import * as sessions from "../lib/fitnessChatSessions.ts";
// Non-trial members with no personal context. No writes to external services.
export const fixtures={
 "@/lib/personalContext":{personalContext:async()=>"",snapshotWorkout:()=>{}},
 "@/lib/individualWorkout":individual,
 "@/lib/fitnessChatSessions":sessions,
 "@/lib/fitnessChatWorkoutDb":{saveChatWorkout:async()=>{throw Error("Unexpected chat workout write")}},
 "@/components/ChatHistory":{__esModule:true,default:"chat-history"}
};
