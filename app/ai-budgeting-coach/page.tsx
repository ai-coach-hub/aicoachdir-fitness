import type { Metadata } from "next";
import CoachLanding, { type CoachInfo } from "@/components/CoachLanding";

const info: CoachInfo = {
  "slug": "ai-budgeting-coach",
  "label": "AI COACHING FOR BUDGETING",
  "title": "AI Budgeting Coach and Monthly Expense Tracker",
  "description": "Make a monthly budget without linking a bank account. Enter expenses in My Budget, compare spending with your plan and adjust for the weeks ahead.",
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
  "limit": "AI budgeting guidance is educational and is not individualized financial, investment, tax or legal advice.",
  "guide": [
    "How much can I spend on groceries this week?",
    "Suppose you planned $500 for groceries and have spent $320. That leaves $180. With two shopping trips left, you could set aside $90 for each. If the first trip costs $105, record it in My Budget and use $75 as the limit for the last trip."
  ]
};
export const metadata: Metadata = {
  title: info.title + " | AI Coach Directory",
  description: info.description,
  alternates: { canonical: "/" + info.slug },
  openGraph: { type: "website", title: info.title, description: info.description, url: "/" + info.slug, images: [{ url: info.image, width: 1536, height: 1024 }] },
  twitter: { card: "summary_large_image", title: info.title, description: info.description, images: [info.image] },
};
export default function Page() { return <CoachLanding info={info} />; }
