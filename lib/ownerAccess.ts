import "server-only";
import {createHash} from "node:crypto";
const digest=(value:string)=>createHash("sha256").update(value).digest("hex");
export function isDirectoryOwner(user:{id:string;primaryEmailAddressId:string|null;emailAddresses:{id:string;emailAddress:string;verification:{status:string}|null}[]} | null){
  if(!user || process.env.VERCEL_ENV!=="production")return false;
  const primary=user.emailAddresses.find(e=>e.id===user.primaryEmailAddressId);
  return primary?.verification?.status==="verified" &&
    digest(user.id)==="349ef6f0cf4c6cc0386f584742b8e135f13b86a5e8d7d2f3c40a994db9c44430" &&
    digest(primary.emailAddress.trim().toLowerCase())==="ac4dffefce622a04aceb0738d00a442ea2e6b78a674d3232c8c6ab77c08d7b62";
}
