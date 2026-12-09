import {notFound} from "next/navigation";
import type {Metadata} from "next";
import SiteHeader from "@/components/SiteHeader";
import PrepaidPricingPreview from "@/components/PrepaidPricingPreview";

export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Membership pricing preview",robots:{index:false,follow:false}};
export default function MembershipPreviewPage(){
  if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="feature/prepaid-memberships-20261208")notFound();
  return <main className="signup-shell"><SiteHeader compact/><PrepaidPricingPreview/></main>;
}
