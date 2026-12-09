"use client";

import { useUser } from "@clerk/nextjs";
import type { ChangeEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import {
  FITNESS_INCLUDED_USES,
  FITNESS_PLAN,
  FITNESS_PRICE,
  tierTermsSelection,
  membershipAcceptanceText,
  TERMS_ACCEPTANCE_TEXT,
  TERMS_VERSION,
} from "@/lib/termsAcceptance";
import {BILLING_TERMS,membershipOffer,type BillingMonths} from "@/lib/prepaidMembership.mjs";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function TermsGate({ children, destination = "fitness", tierSignupsEnabled = false, prepaidEnabled=false,initialTier="growth",initialMonths=1 }: { children: ReactNode; destination?: "fitness" | "budget-coach"; tierSignupsEnabled?: boolean; prepaidEnabled?:boolean; initialTier?:string; initialMonths?:BillingMonths }) {
  const [tier,setTier]=useState(initialTier);
  const [months,setMonths]=useState<BillingMonths>(prepaidEnabled?initialMonths:1);
  const selected=tierSignupsEnabled?(months===1?tierTermsSelection(tier):tierTermsSelection(tier,months)):null;
  const consent=months===1?TERMS_ACCEPTANCE_TEXT:membershipAcceptanceText(tier,months);
  const scroller = useRef<HTMLDivElement | null>(null);
  const filledFromLogin = useRef(false);
  const { isSignedIn, user } = useUser();
  const signedInEmail = user?.primaryEmailAddress?.emailAddress || "";
  const [reachedBottom, setReachedBottom] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");


  useEffect(() => {
    if (isSignedIn && signedInEmail && !filledFromLogin.current) {
      filledFromLogin.current = true;
      setEmail((current) => current || signedInEmail);
    }
  }, [isSignedIn, signedInEmail]);

  const normalizedEmail = email.trim().toLowerCase();
  const emailIsValid =
    normalizedEmail.length > 0 &&
    normalizedEmail.length <= 254 &&
    EMAIL_PATTERN.test(normalizedEmail);

  function handleScroll() {
    const el = scroller.current;
    if (!el) return;
    // Allow only a small rounding tolerance for fractional scroll positions on mobile.
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll > 0 && el.scrollTop >= maxScroll - 2) {
      setReachedBottom(true);
    }
  }

  async function continueToSignup() {
    if (!reachedBottom || !agreed || !emailIsValid || isSaving) return;

    setIsSaving(true);
    setSaveError("");
    const clientAcceptedAt = new Date().toISOString();

    try {
      const response = await fetch("/api/terms-acceptance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          email: normalizedEmail,
          clientAcceptedAt,
          ...(tierSignupsEnabled?{tier}:{}),
          ...(prepaidEnabled?{billingMonths:months}:{}),
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | { ok?: boolean; acceptanceId?: string; acceptedAt?: string; message?: string }
        | null;

      if (!response.ok || !result?.ok || !result.acceptanceId || !result.acceptedAt) {
        setSaveError(
          result?.message ||
            "We couldn't record your agreement. Please try again. You have not been charged."
        );
        setIsSaving(false);
        return;
      }

      const acceptance = {
        acceptanceId: result.acceptanceId,
        email: normalizedEmail,
        termsVersion: TERMS_VERSION,
        acceptedAt: result.acceptedAt,
        clientAcceptedAt,
        acceptanceText: consent,
        plan: selected?.plan || FITNESS_PLAN,
        price: selected?.price || FITNESS_PRICE,
        includedUses: selected?.includedUses || FITNESS_INCLUDED_USES,
      };

      try {
        sessionStorage.setItem("fitnessTermsAcceptance", JSON.stringify(acceptance));
      } catch {
        // Browser storage is only a secondary convenience. The server record already exists.
      }

      const tierQuery=tierSignupsEnabled?`&tier=${tier}${months!==1?`&billingMonths=${months}`:""}`:"";
      window.location.assign(
        isSignedIn
          ? `/fitness/subscribe?destination=${destination}${tierQuery}`
          : `/fitness/create-account?destination=${destination}${tierQuery}`
      );
    } catch {
      setSaveError("We couldn't record your agreement. Please try again. You have not been charged.");
      setIsSaving(false);
    }
  }

  return (
    <section className="terms-card">
      <div className="terms-heading">
        <p className="eyebrow">{isSignedIn ? "MEMBERSHIP REACTIVATION" : "NEW SUBSCRIBER · STEP 1 OF 3"}</p>
        <h1>Review the Terms & Conditions</h1>
        <p>
          Read the complete terms in the scrollable box below. The agreement checkbox unlocks only after you manually scroll to the bottom.
        </p>
      </div>

      {tierSignupsEnabled&&prepaidEnabled&&<fieldset className="terms-tier-chooser" disabled={isSaving}>
        <legend>Billing frequency</legend>
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{BILLING_TERMS.map(t=><button key={t.months} type="button" aria-pressed={months===t.months} className={months===t.months?"primary-button":"secondary-button"} onClick={()=>{setMonths(t.months);setAgreed(false);setSaveError("");}}>{t.label}{t.discount>0?` · Save ${t.discount}%`:""}</button>)}</div>
      </fieldset>}
      {tierSignupsEnabled && <fieldset className="terms-tier-chooser" disabled={isSaving}>
        {prepaidEnabled?<legend>Choose your membership</legend>:<legend>Choose your monthly membership</legend>}
        <div className="terms-tier-options">
          {([
            {id:"starter",name:"Starter",price:"$9",messages:100},
            {id:"growth",name:"Growth",price:"$15",messages:200},
            {id:"premium",name:"Premium",price:"$25",messages:400},
            {id:"elite",name:"Elite",price:"$35",messages:600},
          ] as const).map(plan => (
            <label key={plan.id} className={`terms-tier-option${tier===plan.id?" is-selected":""}`}>
              <input type="radio" name="membership-tier" value={plan.id} checked={tier===plan.id}
                onChange={() => {setTier(plan.id);setAgreed(false);setSaveError("");}}
                disabled={isSaving} />
              <span className="terms-tier-option-top">
                <strong>{plan.name}</strong>
                <span className="terms-tier-radio-mark" aria-hidden="true" />
              </span>
              <span className="terms-tier-price">{months===1?plan.price:`${(membershipOffer(plan.id,months)!.monthlyEquivalentCents/100).toFixed(2)}`}<small>/month</small></span>
              {months!==1&&<span>{tierTermsSelection(plan.id,months)?.price} billed upfront</span>}
              <span className="terms-tier-messages">{plan.messages} AI Coach messages{months!==1?" / month":""}</span>
            </label>
          ))}
        </div>
      </fieldset>}
      <div className="plan-summary" aria-label="Subscription summary">
        <div><span>Plan</span><strong>{selected?.plan || FITNESS_PLAN}</strong></div>
        <div><span>Price</span><strong>{selected?.price || FITNESS_PRICE} </strong></div>
        <div><span>AI Coach Messages</span><strong>{selected?.includedUses || FITNESS_INCLUDED_USES} messages / month</strong></div>
        <div><span>Renewal</span><strong>Automatic until canceled{months!==1?` · ${months===12?"Annually":`Every ${months} months`}`:""}</strong></div>
      </div>

      <div id="signup-terms-instructions" style={{ margin: "0 22px 12px", color: "#eef7ff", fontWeight: 600 }}>
        Scroll inside the Terms &amp; Conditions box below to read the complete agreement. ↓
      </div>
      <div
        id="signup-terms-document"
        className="terms-scroll"
        ref={scroller}
        onScroll={handleScroll}
        tabIndex={0}
        role="region"
        aria-label="Terms and Conditions"
        aria-describedby="signup-terms-instructions"
        style={{ height: "clamp(240px, 55vh, 510px)", overflowY: "scroll", overflowX: "hidden", touchAction: "pan-y", scrollBehavior: "auto", borderColor: "rgba(112,218,106,.55)", scrollbarWidth: "auto" }}
      >
        {children}
        <div className="terms-end">
          <strong>End of Terms & Conditions</strong>
          <span>✓ You have reached the end.</span>
        </div>
      </div>

      <div className="agreement-area">
        <div className="acceptance-email-field">
          <label htmlFor="terms-acceptance-email">Email address</label>
          <p>
            Enter the email you will use for your AI Coach Directory account. This allows us to maintain a durable record of your Terms acceptance.
          </p>
          <input
            id="terms-acceptance-email"
            name="terms-acceptance-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onBlur={() => setEmailTouched(true)}
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              setEmail(e.target.value);
              setSaveError("");
            }}
            placeholder="you@example.com"
            aria-invalid={emailTouched && !emailIsValid}
            aria-describedby="terms-email-help"
          />
          <span id="terms-email-help" className={emailTouched && !emailIsValid ? "email-help error" : "email-help"}>
            {emailTouched && !emailIsValid
              ? "Please enter a valid email address."
              : "Use the same email address when you create or sign in to your AI Coach Directory account."}
          </span>
        </div>

        <label className={reachedBottom ? "check-row" : "check-row disabled"}>
          <input
            type="checkbox"
            checked={agreed}
            disabled={!reachedBottom || isSaving}
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              setAgreed(e.target.checked);
              setSaveError("");
            }}
          />
          <span>{consent}</span>
        </label>

        <div aria-live="polite">
          {!reachedBottom && (
            <p className="status-note">Scroll inside the Terms &amp; Conditions box above until you reach the end to enable the agreement checkbox.</p>
          )}
          {reachedBottom && !agreed && (
            <p className="status-note success">You reached the end. Check the agreement box to continue.</p>
          )}
        </div>

        <div className="verification-reminder" role="note" aria-label="Verification email reminder">
          <strong>{isSignedIn ? "Your existing login will be reused" : "First-time signup reminder"}</strong>
          <span>{isSignedIn
            ? "You will not need to create another account. Your existing workouts and coach history stay associated with this email."
            : "After you create your AI Coach Directory account, look for the verification email. If you do not see it within a few minutes, please check your Spam or Junk folder."}</span>
        </div>

        {saveError && (
          <p className="acceptance-save-error" role="alert">{saveError}</p>
        )}

        <button
          className="primary-button full-button"
          disabled={!reachedBottom || !agreed || !emailIsValid || isSaving}
          onClick={continueToSignup}
        >
          {isSaving ? "Recording Your Agreement…" : isSignedIn ? "Continue to Reactivate Membership" : "Continue to Create Your Account"}
        </button>


        <p className="microcopy center">
          {isSignedIn
            ? "Next, your existing account will continue to secure billing verification without another signup."
            : "Step 2 creates your AI Coach Directory sign-in. Step 3 completes the secure AI Coach Directory membership."}
        </p>
      </div>
    </section>
  );
}
