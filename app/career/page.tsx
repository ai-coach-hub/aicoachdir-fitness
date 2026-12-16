import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { careerPreviewEnabled, careerTester } from '@/lib/careerCoachAccess';
import CareerPreview from './CareerPreview';
export const dynamic = 'force-dynamic';
export default async function CareerPage() {
  if (!careerPreviewEnabled()) notFound();
  const {userId} = await auth();
  if (userId && !await careerTester()) return <main className="site-shell"><h1>Private Career Coach preview</h1><p>This account needs a verified, approved primary email. Open the preview in a private window to switch accounts.</p></main>;
  if (!userId) return <main className="site-shell"><h1>Private Career Coach preview</h1><p>Sign in with an approved verified test account.</p><Link href="/sign-in?redirect_url=%2Fcareer">Sign in</Link></main>;
  return <main className="site-shell" style={{padding:'32px 0'}}><h1>AI Coaching for Career</h1>{process.env.CAREER_PREVIEW_GENERATION_ENABLED !== 'true' && <p>You can save goals and action steps. AI replies are currently off.</p>}<CareerPreview/></main>;
}
