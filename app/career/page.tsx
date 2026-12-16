import Link from 'next/link';
import { notFound } from 'next/navigation';
import { careerPreviewEnabled, careerTester } from '@/lib/careerCoachAccess';
import CareerPreview from './CareerPreview';
export const dynamic = 'force-dynamic';
export default async function CareerPage() {
  if (!careerPreviewEnabled()) notFound();
  if (!await careerTester()) return <main className="site-shell"><h1>Private Career Coach preview</h1><p>Sign in with an approved verified test account.</p><Link href="/sign-in?redirect_url=%2Fcareer">Sign in</Link></main>;
  return <main className="site-shell" style={{padding:'32px 0'}}><h1>AI Coaching for Career</h1><CareerPreview/></main>;
}
