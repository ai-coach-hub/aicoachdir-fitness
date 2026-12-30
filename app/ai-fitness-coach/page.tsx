import { trialsEnabled } from "@/lib/coachTrial";
import type { Metadata } from "next";
import CoachLanding, { type CoachInfo } from "@/components/CoachLanding";

const info: CoachInfo = {
  "slug": "ai-fitness-coach",
  "label": "AI COACHING FOR FITNESS",
  "title": "AI Fitness Coach for Home and Gym Workouts",
  "description": "Build a workout plan around your schedule, goals and equipment. Save routines in My Workouts and adapt a gym session for days you train at home.",
  "image": "/images/ai-coaching-for-fitness.jpg",
  "intro": "Get practical workout guidance that fits your schedule, experience and available equipment. Build a routine, review your saved workouts and adjust your plan as your needs change.",
  "cta": "Start Fitness Coach",
  "href": "/fitness/signup?destination=fitness",
  "tool": "My Workouts",
  "toolHref": "/fitness/chat?view=workouts",
  "features": [
    [
      "Build a workout plan",
      "Tell your coach your fitness goals, available equipment and time. Ask for a plan that fits your routine."
    ],
    [
      "Adapt your workouts",
      "Ask for adjustments when your schedule or equipment changes. Work toward consistency at a manageable pace."
    ],
    [
      "Return to saved workouts",
      "Use My Workouts to review your saved plans and stay organized."
    ]
  ],
  "example": "I have 30 minutes and a pair of dumbbells. Help me plan a balanced strength workout.",
  "limit": "AI fitness guidance is educational, not medical advice or a substitute for an individualized assessment by a qualified professional.",
  "guide": [
    "How can I fit a workout into a busy week?",
    "Start with two time slots you can reliably keep. For example, reserve 25 minutes at the gym on Tuesday and 15 minutes at home on Saturday. List the equipment at each location. Ask for a shorter version of each session and save both versions in My Workouts."
  ]
};
const searchTitle = trialsEnabled() ? "AI Fitness Coach | 7-Day Free Trial" : info.title;
const summary = trialsEnabled() ? "Plan home and gym workouts around your schedule, save routines and log sets. New members get 7 days free with 30 shared messages. No card required." : info.description;
export const metadata: Metadata = {
  title: searchTitle + " | AI Coach Directory",
  description: summary,
  alternates: { canonical: "/" + info.slug },
  openGraph: { type: "website", title: searchTitle, description: summary, url: "/" + info.slug, images: [{ url: info.image, width: 1536, height: 1024 }] },
  twitter: { card: "summary_large_image", title: searchTitle, description: summary, images: [info.image] },
};
export default function Page() { return <CoachLanding info={info} />; }
