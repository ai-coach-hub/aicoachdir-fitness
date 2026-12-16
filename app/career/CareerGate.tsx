'use client';
import { SignIn, SignOutButton, useAuth } from '@clerk/nextjs';
import { useEffect, useState } from 'react';
import CareerPreview from './CareerPreview';

export default function CareerGate({generation}:{generation:boolean}) {
  const { isLoaded, isSignedIn, sessionId } = useAuth();
  if (!isLoaded) return <p role="status">Checking your session…</p>;
  if (!isSignedIn) return <SignIn routing="hash" forceRedirectUrl="/career"/>;
  return <VerifiedPreview key={sessionId} generation={generation}/>;
}

function VerifiedPreview({generation}:{generation:boolean}) {
  const {getToken} = useAuth();
  const [status,setStatus] = useState('checking');
  const [attempt,setAttempt] = useState(0);
  useEffect(()=>{
    const controller = new AbortController();
    async function check() {
      try {
        const token = await getToken({skipCache:true});
        if (!token) throw Error();
        const response = await fetch('/api/career/plan',{
          headers:{Authorization:'Bearer '+token}, cache:'no-store',
          redirect:'error',signal:controller.signal
        });
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setStatus(response.status===403?'denied':'storage');
          return;
        }
        const data = await response.json();
        if (!controller.signal.aborted) setStatus(Array.isArray(data.items)?'ready':'error');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }
    void check();
    return ()=>controller.abort();
  },[getToken,attempt]);
  if (status==='checking') return <p role="status">Opening your career plan…</p>;
  if (status==='ready') return <>
    {!generation && <p>You can save goals and action steps. AI replies are currently off.</p>}
    <CareerPreview/>
  </>;
  return <>
    <p role="alert">{status==='denied'?'Preview access was denied. Check that your primary email is verified and approved.':status==='storage'?'Your career plan is unavailable.':'We could not verify your session.'}</p>
    <button onClick={()=>{setStatus('checking');setAttempt(n=>n+1)}}>Try again</button>
    <SignOutButton redirectUrl="/career"><button>Sign out</button></SignOutButton>
  </>;
}
