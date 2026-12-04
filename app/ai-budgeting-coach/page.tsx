import type { Metadata } from "next";
import CoachLanding, { type CoachInfo } from "@/components/CoachLanding";

const info: CoachInfo = {
  "slug": "ai-budgeting-coach",
  "label": "AI COACHING FOR BUDGETING",
  "headline": "Take control of your budget and plan with confidence.",
  "title": "AI Budgeting Coach for Monthly Budget Planning",
  "description": "Plan monthly spending, organize expenses and track your budget with AI budgeting guidance and a manual budget tracker.",
  "image": "/images/ai-coaching-for-budgeting.avif",
  "intro": "Organize your monthly income and spending in a practical budget. Use coaching to think through priorities and the manual My Budget tracker to record your numbers.",
  "cta": "Start Budgeting Coach",
  "href": "/fitness/signup?destination=budget-coach",
  "tool": "My Budget",
  "toolHref": "/budgeting/launch?destination=tracker",
  "features": [
    [
      "Plan your month",
      "Break your income into categories such as groceries, housing and savings."
    ],
    [
      "Track spending manually",
      "Enter expenses in My Budget and review planned amounts, spending and remaining balances. No bank connection is required."
    ],
    [
      "Adjust as life changes",
      "Ask for help reviewing your priorities when expenses or income change."
    ]
  ],
  "example": "Help me build a monthly budget around $4,000 of income and identify categories I should plan for.",
  "limit": "AI budgeting guidance is educational and is not individualized financial, investment, tax or legal advice."
};
export const metadata: Metadata = {
  title: info.title + " | AI Coach Directory",
  description: info.description,
  alternates: { canonical: "/" + info.slug },
  openGraph: { type: "website", title: info.title, description: info.description, url: "/" + info.slug, images: [{ url: info.image, width: 1536, height: 1024 }] },
  twitter: { card: "summary_large_image", title: info.title, description: info.description, images: [info.image] },
};
export default function Page() { return <CoachLanding info={info} />; }
