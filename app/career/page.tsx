import { notFound } from 'next/navigation';
import { careerPreviewEnabled } from '@/lib/careerCoachAccess';
import CareerGate from './CareerGate';
export const dynamic = 'force-dynamic';
export default function CareerPage() {
  if (!careerPreviewEnabled()) notFound();
  return <main className="site-shell" style={{padding:'32px 0'}}>
    <h1>Career Coach preview</h1>
    <CareerGate generation={process.env.CAREER_PREVIEW_GENERATION_ENABLED === 'true'}/>
  </main>;
}
