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
export const metadata: Metadata = {
  title: info.title + " | AI Coach Directory",
  description: info.description,
  alternates: { canonical: "/" + info.slug },
  openGraph: { type: "website", title: info.title, description: info.description, url: "/" + info.slug, images: [{ url: info.image, width: 1536, height: 1024 }] },
  twitter: { card: "summary_large_image", title: info.title, description: info.description, images: [info.image] },
};
export default function Page() { return <CoachLanding info={info} />; }
