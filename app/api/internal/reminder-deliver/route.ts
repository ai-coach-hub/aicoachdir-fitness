import {handleCallback} from "@vercel/queue";
import {deliver,type Event} from "@/lib/reminderServer";
export const runtime="nodejs";
export const POST=handleCallback(async (event:Event)=>deliver(event),{
  retry:(_,meta)=>meta.deliveryCount>=4?{acknowledge:true}:{afterSeconds:60}
});
