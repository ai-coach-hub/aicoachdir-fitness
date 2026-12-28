import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import CareerPreview from './CareerPreview';
import { notFound } from 'next/navigation';
import { careerLive, careerTester, careerPreviewEnabled } from '@/lib/careerCoachAccess';
import CareerGate from './CareerGate';
export const dynamic = 'force-dynamic';
export default async function CareerPage() {
  if(careerLive()){
    if(!(await auth()).userId)redirect('/sign-in?redirect_url=%2Fcareer');
    if(!await careerTester())return <main className="site-shell"><h1>Career Coach</h1><p>Sign in with a verified membership to continue.</p><Link href="/dashboard">Member dashboard</Link></main>;
    return <main className="site-shell" style={{padding:'32px 0'}}><Link href="/dashboard">Back to dashboard</Link><h1>Career Coach</h1><CareerPreview/></main>;
  }
  if (!careerPreviewEnabled()) notFound();
  return <main className="site-shell" style={{padding:'32px 0'}}>
    <h1>Career Coach preview</h1>
    <CareerGate generation={process.env.CAREER_PREVIEW_GENERATION_ENABLED === 'true'}/>
  </main>;
}

export const metadata = { robots: { index: false, follow: true } };
