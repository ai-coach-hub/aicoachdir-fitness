"use client";

import Link from "next/link";
import { SignUp, useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import {parseBillingMonths} from "@/lib/prepaidCommerce.mjs";

type StoredAcceptance = { email?: unknown };

function acceptedEmail() {
  try {
    const raw = sessionStorage.getItem("fitnessTermsAcceptance");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as StoredAcceptance;
    return typeof parsed.email === "string"
      ? parsed.email.trim().toLowerCase()
      : "";
  } catch {
    return "";
  }
}

export default function FitnessCreateAccountPage() {
  const destination = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("destination") === "budget-coach" ? "budget-coach" : "fitness";
  const requestedTier=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("tier"):"";
  const months=typeof window!=="undefined"?parseBillingMonths(new URLSearchParams(window.location.search).get("billingMonths")??undefined):1;
  const tierQuery=requestedTier&&["starter","growth","premium","elite"].includes(requestedTier)?`&tier=${requestedTier}${months&&months!==1?`&billingMonths=${months}`:""}`:"";
  const { isLoaded, isSignedIn } = useUser();
  const [email, setEmail] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn) {
      window.location.replace(`/fitness/subscribe?destination=${destination}${tierQuery}`);
      return;
    }

    const value = acceptedEmail();
    // Terms acceptance is stored on the server. Session storage only prefills
    // the email; its absence must not trap a customer in a Terms redirect loop.
    setEmail(value);
    setReady(true);
  }, [isLoaded, isSignedIn]);

  return (
    <main className="signup-shell">
      <SiteHeader compact />
      <section className="login-config-card" aria-labelledby="create-account-heading">
        <p className="eyebrow">NEW SUBSCRIBER · STEP 2 OF 3</p>
        <h1 id="create-account-heading">Create your AI Coach Directory account</h1>
        <p>
          This is the only account you will use to access your Fitness Coach,
          Budgeting Coach, My Workouts, and My Budget.
        </p>

        {!ready ? (
          <p className="status-note">Preparing account setup…</p>
        ) : (
          <div style={{ display: "flex", justifyContent: "center", margin: "28px 0" }}>
            <SignUp
              routing="hash"
              initialValues={email ? { emailAddress: email } : undefined}
              forceRedirectUrl={`/fitness/subscribe?destination=${destination}${tierQuery}`}
              signInUrl={`/fitness/login?destination=${destination}${tierQuery}`}
            />
          </div>
        )}

        <div className="verification-reminder" role="note">
          <strong>Verification email</strong>
          <span>
            Use the same email you entered when accepting the Terms. Your agreement
            is checked again on the server before checkout. If the verification
            email does not arrive, check your Spam or Junk folder.
          </span>
        </div>

        <div className="cta-row">
          <Link href={`/fitness/signup?destination=${destination}${tierQuery}`} className="secondary-button">
            Back to Terms
          </Link>
        </div>
      </section>
    </main>
  );
}
