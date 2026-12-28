import { TERMS_VERSION } from "./termsMeta";

export const trialVersion = TERMS_VERSION;
export const trialConsent = "I am at least 18 and agree to the Terms & Conditions, including arbitration, the class-action waiver, AI limitations and fitness risks. My free trial includes 30 messages shared across four coaches for 7 days. It ends automatically without a charge.";

// Group common mailbox aliases for eligibility only. Never change login or data ownership.
export function trialIdentity(email:string) {
  const [local,domain] = email.split("@");
  if (domain === "gmail.com" || domain === "googlemail.com")
    return local.split("+")[0].replaceAll(".", "") + "@gmail.com";
  return email;
}
