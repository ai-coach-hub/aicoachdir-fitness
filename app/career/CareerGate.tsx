'use client';
import { useSignIn, SignOutButton, useAuth } from '@clerk/nextjs';
import { useEffect, useState } from 'react';
import CareerPreview from './CareerPreview';

export default function CareerGate({generation}:{generation:boolean}) {
  const { isLoaded, isSignedIn, sessionId } = useAuth();
  if (!isLoaded) return <p role="status">Checking your session…</p>;
  if (!isSignedIn) return <PreviewLogin/>;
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

function PreviewLogin() {
  const {signIn} = useSignIn();
  const [step,setStep] = useState('login');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [email,setEmail] = useState('');
  const [passwordMode,setPasswordMode] = useState(false);
  useEffect(()=>{
    if(!busy)return;
    const controller=new AbortController();
    async function recover(){
      try {
        const response=await fetch('/api/career/plan',{
          cache:'no-store',credentials:'same-origin',redirect:'error',
          signal:controller.signal
        });
        if(!response.ok)return;
        const data=await response.json();
        if(!controller.signal.aborted && Array.isArray(data.items))window.location.replace('/career');
      } catch { /* Stay on the verification form if no active session is confirmed. */ }
    }
    const checks=step==='login'&&!passwordMode?[]:[4000,10000,20000].map(ms=>setTimeout(recover,ms));
    const timer=setTimeout(()=>{
      setError('Sign-in is taking longer than expected. Check your session before requesting another code.');
    },25000);
    return ()=>{controller.abort();checks.forEach(t=>clearTimeout(t));clearTimeout(timer)};
  },[busy,step,passwordMode]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy)return;
    const data=new FormData(event.currentTarget);
    const code=String(data.get('code')||'').trim();
    setError('');setBusy(true);
    try {
      const result = step==='second' ? await signIn.mfa.verifyEmailCode({code})
        : step==='authenticator' ? await signIn.mfa.verifyTOTP({code})
        : step==='code' ? await signIn.emailCode.verifyCode({code})
        : passwordMode ? await signIn.password({identifier:email.trim(),password:String(data.get('password')||'')})
        : await signIn.emailCode.sendCode({emailAddress:email.trim()});
      if(result.error){setError(result.error.message || 'Verification failed. Please try again.');return}
      const status=String(signIn.status);
      if(status==='complete'){
        const done=await signIn.finalize({navigate:async({decorateUrl})=>{
          window.location.replace(decorateUrl('/career'));
        }});
        if(done.error)setError(done.error.message);
        else {setError('');setStep('finished')}
      } else if(status==='needs_second_factor'||status==='needs_client_trust'){
        if(signIn.supportedSecondFactors?.some(f=>f.strategy==='totp')){setStep('authenticator');return}
        const sent=await signIn.mfa.sendEmailCode();
        if(sent.error)setError(sent.error.message);
        else setStep('second');
      } else if(step==='login'&&!passwordMode)setStep('code');
      else setError('Clerk needs another verification step ('+status+').');
    } catch {setError('Could not finish Clerk verification. Reload to try again.')}
    finally {setBusy(false)}
  }
  const field={padding:12,borderRadius:8,background:'white',color:'#20162e',width:'100%',boxSizing:'border-box' as const};
  return <form onSubmit={submit} style={{maxWidth:420,display:'grid',gap:16,padding:24,background:'#251c37',color:'white',borderRadius:16}}>
    {step==='login'?<>
      <label>Trial account email<input style={field} type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
      {passwordMode&&<label>Password<input style={field} type="password" name="password" autoComplete="current-password" required/></label>}
    </>:step==='finished'?<p>Verification completed. Reload if the plan hasn’t opened.</p>:<label key={step}>
      {step==='authenticator'?'Enter your authenticator code':step==='second'?'Enter the additional code from Clerk’s latest email':'Enter the code emailed to '+email}
      <input style={field} disabled={busy} name="code" inputMode="numeric" autoComplete="one-time-code" required/>
    </label>}
    <div id="clerk-captcha"/>
    {error&&<p role="alert">{error}</p>}
    {step!=='finished'&&<button style={{...field,fontWeight:700}} disabled={busy}>{busy?'Checking…':step==='login'?(passwordMode?'Sign in':'Email me a code'):'Verify code'}</button>}
    {step==='login'&&<button type="button" style={field} disabled={busy} onClick={()=>{setPasswordMode(!passwordMode);setError('')}}>{passwordMode?'Use an email code':'Use password instead'}</button>}
    {(step!=='login'||error)&&<a style={{color:'white'}} href="/career">Check existing session</a>}
  </form>
}
