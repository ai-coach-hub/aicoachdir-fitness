import {auth} from "@clerk/nextjs/server";
import {redirect} from "next/navigation";
import {careerLive} from "@/lib/careerCoachAccess";
import {lifeTester} from "@/lib/lifeCoachAccess";
import {configured} from "@/lib/reminderServer";
import Settings from "./Settings";
export default async function Reminders(){
  const {userId}=await auth();
  if(!userId)redirect("/fitness/login?destination=reminders");
  const life=await lifeTester().catch(()=>null);
  return <Settings publicKey={configured()?process.env.REMINDER_PUBLIC_KEY!:""} life={life===userId} career={careerLive()}/>;
}
