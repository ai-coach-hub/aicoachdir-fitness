import { currentUser } from '@clerk/nextjs/server';
export function careerPreviewEnabled() {
  return process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'feature/career-coach-sandbox-20261209' &&
    process.env.CAREER_PREVIEW_ENABLED === 'true';
}
export async function careerTester() {
  if (!careerPreviewEnabled()) return null;
  const user = await currentUser();
  const primary = user?.emailAddresses.find(e => e.id === user.primaryEmailAddressId);
  if (!user || primary?.verification?.status !== 'verified') return null;
  const allowed = (process.env.CAREER_TESTER_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
  const email = primary.emailAddress.trim().toLowerCase();
  const trial = process.env.CAREER_PREVIEW_TEST_EMAIL?.trim().toLowerCase();
  return (allowed.includes(user.id) || (!!trial && email === trial)) ? { id: user.id, email: primary.emailAddress.trim().toLowerCase() } : null;
}
