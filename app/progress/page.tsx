import {auth} from "@clerk/nextjs/server";
import {redirect} from "next/navigation";
import Progress from "./Progress";
export default async function ProgressPage(){
  if(!(await auth()).userId)redirect("/fitness/login?destination=progress");
  return <Progress/>;
}
