# Prepaid memberships — implementation staging

Owner-approved 2026-12-08: preserve the current four-tier monthly prices and monthly allowances; add recurring 3-month (10% off), 6-month (15% off) and annual (20% off) options. No existing subscription changes automatically.

| Tier | Monthly messages | 1 month | 3 months | 6 months | 12 months |
| --- | ---: | ---: | ---: | ---: | ---: |
| Starter | 100 | $9 | $24.30 | $45.90 | $86.40 |
| Growth | 200 | $15 | $40.50 | $76.50 | $144 |
| Premium | 400 | $25 | $67.50 | $127.50 | $240 |
| Elite | 600 | $35 | $94.50 | $178.50 | $336 |

## Stage 1 — pricing and validation
- Pure catalog, exact-cent pricing, strict price and subscription identity/period validation, monthly anniversary window calculation, and unit tests.
- A preview-only, branch-pinned pricing selector at /membership-preview. No checkout calls. No production route exposure.
- Existing monthly and grandfathered Stripe subscriptions remain unchanged.

## Release blockers / implementation stages
1. Verify an isolated Stripe test account is available and review actual provider-cost and payment-processing margins, including high-usage and refund scenarios. Do not publish merely because historical estimates suggest margins.
2. Add 12 recurring prices to existing four products in test mode first; use interval month with counts 3 and 6, year with count 1. Verify account, product, price IDs, currency, tax behavior, amount and interval on server. Keep existing monthly catalog unchanged; use a separate approved prepaid catalog.
3. Propagate selected tier and billing interval through signup, durable Terms acceptance, Clerk redirects, checkout confirmation, reservation and metadata. Record full renewal charge, interval, monthly quota and auto-renew consent. Reject invalid/stale or mismatched reserved checkout and Terms selection; do not fall back to monthly. Existing terms Section 10 already covers disclosed intervals and paid-through cancellation; review concrete checkout disclosures with owner/counsel without invalidating historical agreements.
4. Verify signed invoice.paid, successful payment, invoice/subscription/customer/member identity, exact approved price, paid non-prorated invoice line and entire billing term. Provision one durable monthly wallet per month within the paid period, transactionally and idempotently; do not grant a whole term's allowance at once. Do not mint wallets based on subscription status alone. Never recreate historical/part-used wallets. Handle refunds, chargebacks, unpaid renewals, out-of-order webhooks, revoked access and future-window invalidation. Usage resolver must select only current paid, approved monthly window. Existing monthly and legacy paths untouched.
5. Display actual term, renewal charge, renewal date and remaining paid access in member management. Preserve period-end cancellation and resume; initially keep tier/term switching unavailable for prepaid members unless correctly scheduled or prorated. Never create a duplicate subscription.
6. Verify full test-mode customer journeys: all 12 prices and unchanged monthly plans, exact accepted price/term, charge-free preview, cancellation/resume, refund/payment failure, renewal boundaries (including end of month/leap year), concurrent message reservations, grandfathered and older member access.
7. Only after passing and owner release approval: create/verify live prices, set separate release flag/catalog, stage production deployment, verify exact deployment and publish.

Test command: node --test tests/prepaid-membership.test.mjs

## Stage 2 — sandbox catalog and checkout binding
All 12 sandbox prices created and read-back verified on 2026-12-08 in AI Coach Directory Testing. Separate catalog recorded in `lib/prepaidCommerce.mjs`. Existing sandbox monthly prices unchanged. New Terms selection, durable exact upfront amount and renewal consent, account redirects, checkout price verification, and reservation binding staged. Preview read-only endpoint `/api/billing/prepaid-preview` checks all 12 prices with test credentials; no checkout or database writes in that endpoint. Production prepaid purchase flag and paid-term ledger approval remain OFF. Do not activate until the paid wallet, refunds/disputes, renewal/cancellation and end-to-end sandbox checks pass. Existing monthly terms retain their old acceptance text/version. Initial term changes for paid prepaid customers remain disabled pending separate policy and testing.

## Stage 3 — paid-term settlement and account display
The paid-invoice ledger binds the exact subscription, customer, price, consent record and successful charge before monthly authorization. No future wallets are preallocated; the existing reservation function opens only the current monthly allowance after the paid term and charge are checked. Any refund or dispute blocks new message authorizations pending support review; past usage is not erased. The prepaid account summary displays the full charge and paid-through/renewal date, and the existing tier-change flow is unavailable for prepaid members.

On 2026-12-09, the production ledger migration was applied to the verified Neon production branch. The table was empty after creation, and the PUBLIC role had neither SELECT nor INSERT access. Stripe's live customer portal was verified with period-end cancellation enabled and plan switching and quantity changes disabled.

## Stage 4 — live catalog and release
All 12 live prices were created on the existing four Stripe products and read back with the approved USD amount and recurring interval. Existing monthly prices remain active and unchanged. The encrypted production `LIVE_PREPAID_PRICE_CATALOG` contains the separate 12-price catalog. CI passed the full regression suite and TypeScript validation on commit `843fbc2b04f61e3378ca99ae9cba5dc6941ab4b4`. The dedicated prepaid release flags remain the final activation control so the merged production build can be verified before public enrollment is enabled.
