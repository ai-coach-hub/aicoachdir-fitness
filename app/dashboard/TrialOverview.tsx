import {memberUsageDisplay} from "@/lib/memberUsageDisplay";
import Link from "next/link";
import styles from "./dashboard.module.css";
export default async function TrialOverview({email,trial}:{email:string,trial:{welcome:boolean,end:string}}){
 const meter=await memberUsageDisplay(email).catch(()=>null);
 return <div>
        <p><strong>{trial.welcome?"Welcome Back Trial":"Free week"}</strong> · {meter?.kind==="shared" && meter.limit===30 ? meter.remaining+" of 30 messages left" : "All four coaches included"}</p>
        <p>Plan a workout, build a monthly budget, track a habit or practice an interview. All four coaches share 30 messages.</p>
        <p>Using My Tools and reviewing progress costs no messages.</p>
        <p>Ends {new Date(trial.end).toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"})} CT. No automatic charge.</p>
        {meter?.kind==="shared" && !meter.remaining && <p>Keep using saved tools until your trial ends, or subscribe for more messages.</p>}
        <Link href="/fitness/signup?paid=1" className={styles.reminder}>See paid plans</Link>
      </div>;
}
