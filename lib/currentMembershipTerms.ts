import { ensureTermsAcceptanceSchema } from "@/lib/termsAcceptanceDb";
import {
  FITNESS_INCLUDED_USES, FITNESS_PLAN, FITNESS_PRICE, TERMS_VERSION, tierTermsSelection, membershipAcceptanceText,
} from "@/lib/termsAcceptance";
import {parseBillingMonths} from "@/lib/prepaidCommerce.mjs";

export async function currentMembershipTermsId(email: string, tier?: unknown, billingMonths?:unknown) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized) return "";
  const months=parseBillingMonths(billingMonths);
  if(months===null)return "";
  const selection = tierTermsSelection(tier,months);
  if(months!==1&&!selection)return "";
  const consent=months===1?null:membershipAcceptanceText(tier,months);
  const sql = await ensureTermsAcceptanceSchema();
  const plan = selection?.plan || FITNESS_PLAN;
  const price = selection?.price || FITNESS_PRICE;
  const messages = selection?.includedUses || FITNESS_INCLUDED_USES;
  const accepted = await sql`
    SELECT id::text AS id
    FROM terms_acceptances
    WHERE email = ${normalized}
      AND terms_version = ${TERMS_VERSION}
      AND plan = ${plan}
      AND price = ${price}
      AND included_uses = ${messages}
      AND (${consent}::text IS NULL OR acceptance_text = ${consent})
    ORDER BY accepted_at DESC LIMIT 1
  `;
  // A durable acceptance of the current, unchanged Terms carries forward
  // between sign-ins or reactivations. New versions require fresh agreement.
  return String(accepted[0]?.id || "");
}
