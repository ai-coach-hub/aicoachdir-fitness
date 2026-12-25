# AI Coach Directory mobile preview

This branch contains a standalone Expo project under mobile/. Keep it separate from the Next.js deployment. Use Node 24 and npm from this directory.

    npm ci
    npm run check
    npm test
    EXPO_PUBLIC_MEMBER_PREVIEW=1 npm run bundle
    npx expo prebuild --no-install
    EXPO_PUBLIC_MEMBER_PREVIEW=1 npm start

The default build offers a daily checklist. The preview flag also enables browser shortcuts for the existing four coaches, saved tools, progress, reminders, privacy and deletion. The browser handles member authentication. No payment SDK, cookie copying, purchase links in the planner, or credentials are included. The linked web experience can reach Stripe. Keep these shortcuts in internal testing only. The flag is public build configuration and must never control member access.

The planner stores only the local date, four choice indexes and completion bits in SecureStore. It works without a network. This is per device, shared by people using that installation, and separate from member records. Reset clears choices and completions. When integrating accounts, scope storage to the authenticated subject and clear it on sign-out and deletion.

Prebuild regenerates ignored native folders. Export produces Hermes bundles, not installable packages. For local device builds use Xcode and CocoaPods on macOS or Android Studio with an Android SDK. Replace placeholder application IDs, icons and signing settings before distribution.

## Store readiness

Initial scope for review is the United States. Confirm storefront, pricing, taxes, refunds and payment policy again before submission. Do not migrate existing subscribers or change their Stripe terms.

- Apple permits US storefront purchase links under 3.1.1(a). Evaluate 3.1.3(b) separately for multiplatform access, including in-app purchase availability. Do not assume that a coaching subscription qualifies as a free companion. Resolve StoreKit and receipt validation requirements before unlocking paid services. See https://developer.apple.com/app-store/review/guidelines/
- For Google Play, first evaluate a consumption-only client. Remove signup, upgrade and indirect payment paths from the signed-in experience, including support, cancellation and account pages. If external purchases are desired, assess enrollment, reporting, integration and fees first. See https://support.google.com/googleplay/android-developer/answer/10281818 and https://support.google.com/googleplay/android-developer/answer/16470497
- Implement native Clerk sign-in and server-verified membership with the existing user ID. Keep the owner dashboard private. Test expired, legacy, prepaid and active accounts before submission. Use the existing server message meter. A device-side plan selection must never grant paid access.
- Test signed-in native conversations and saved tools, account deletion, sign-out, restore purchases where applicable, notification permissions and foreground/background navigation. Expense reminders should open My Budget. Include tests for existing Stripe subscribers to prevent double billing.
- Prepare screenshots from actual builds, review credentials, AI content reporting, privacy disclosures and reviewer instructions. Verify the data notice and deletion process including processors and manual completion. Review Apple minimum functionality and Google Play user data rules.
- Test reset, local midnight, airplane mode, screen reader and large text on both platforms. Verify on physical devices before any submission.

## Candidate listing copy for the integrated app

**AI Coach Directory**

Plan workouts, track spending, build habits and prepare for interviews.

Choose a daily action for each coach. Check off progress on your phone and revisit your saved workouts, monthly budget, personal goals and career plan. AI coaching requires a membership and internet access.

Privacy https://www.aicoachdir.com/privacy

Account deletion https://www.aicoachdir.com/delete-account
