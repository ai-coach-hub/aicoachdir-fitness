import { trialsEnabled } from "@/lib/coachTrial";
import type { Metadata } from "next";
import CoachLanding, { type CoachInfo } from "@/components/CoachLanding";

const info: CoachInfo = {
  "slug": "ai-life-coach",
  "label": "AI COACHING FOR LIFE",
  "title": "AI Life Coach for Daily Habits and Goals",
  "description": "Turn a personal goal into a daily routine, choose a small first step and review progress in My Goals with your AI Life Coach.",
  "image": "/images/ai-coaching-for-life.jpg",
  "intro": "Turn broad personal goals into manageable steps. Explore routines, reflect on progress and develop habits that fit your everyday life.",
  "cta": "Start Life Coach",
  "href": "/life",
  "tool": "Member Login",
  "toolHref": "/fitness/login",
  "features": [
    [
      "Set meaningful goals",
      "Break a larger goal into specific, achievable next steps."
    ],
    [
      "Build daily habits",
      "Explore small routines that work with your schedule and priorities."
    ],
    [
      "Reflect and adjust",
      "Use coaching to review what is working and refine your approach over time."
    ]
  ],
  "example": "Help me create a simple evening routine that makes tomorrow easier.",
  "limit": "AI life coaching is not therapy, mental health treatment or crisis support.",
  "guide": [
    "How do I stick to a new habit when my schedule changes?",
    "Tie the habit to something you already do. If you want to read more, try reading for five minutes after brushing your teeth. On a late night, read one paragraph. After a week, review which evenings worked and choose whether to change the time or the size of the goal."
  ]
};
const searchTitle = trialsEnabled() ? "AI Life Coach | 7-Day Free Trial" : info.title;
const summary = trialsEnabled() ? "Set weekly goals, track daily habits and review your progress with an AI coach. New members get 7 days free with 30 shared messages. No card required." : info.description;
export const metadata: Metadata = {
  title: searchTitle + " | AI Coach Directory",
  description: summary,
  alternates: { canonical: "/" + info.slug },
  openGraph: { type: "website", title: searchTitle, description: summary, url: "/" + info.slug, images: [{ url: info.image, width: 1536, height: 1024 }] },
  twitter: { card: "summary_large_image", title: searchTitle, description: summary, images: [info.image] },
};
export default function Page() { return <CoachLanding info={info} />; }
