import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import {termsHtml} from "@/lib/termsContent";

export const metadata = {
  title:"Privacy and Data Notice | AI Coach Directory",
  alternates:{canonical:"/privacy"},
};

export default function PrivacyPage(){
  // Use the published Terms as the single source. If the headings change,
  // show the full document so the notice remains available.
  const start=termsHtml.indexOf('<h2 id="privacy-data-notice">');
  const end=termsHtml.indexOf("<h2",start+1);
  const notice=start>=0 && end>start ? termsHtml.slice(start,end) : termsHtml;
  return <main className="legal-shell">
    <SiteHeader compact />
    <article className="legal-page-card">
      <p className="eyebrow">KCB Integrative LLC · AI Coach Directory</p>
      <h1>Privacy and Data Notice</h1>
      <p>This notice is part of our <Link href="/terms">Terms &amp; Conditions</Link>.</p>
      <div className="legal-copy" dangerouslySetInnerHTML={{__html:notice}} />
      <Link href="/delete-account" style={{display:"block",padding:"14px 0",textDecoration:"underline"}}>Delete account</Link>
          <p><Link href="/contact">Contact support</Link> · <Link href="/">Home</Link></p>
    </article>
  </main>;
}
