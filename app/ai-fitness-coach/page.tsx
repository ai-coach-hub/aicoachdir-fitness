import type { Metadata } from "next";
import CoachLanding, { type CoachInfo } from "@/components/CoachLanding";

const info: CoachInfo = {
  "slug": "ai-fitness-coach",
  "label": "AI COACHING FOR FITNESS",
  "headline": "Build a stronger fitness routine that works for you.",
  "title": "AI Fitness Coach for Personalized Workout Plans",
  "description": "Build a workout routine around your goals, schedule and equipment with AI fitness coaching and saved workouts.",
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
  "limit": "AI fitness guidance is educational, not medical advice or a substitute for an individualized assessment by a qualified professional."
};
export const metadata: Metadata = {
  title: info.title + " | AI Coach Directory",
  description: info.description,
  alternates: { canonical: "/" + info.slug },
  openGraph: { type: "website", title: info.title, description: info.description, url: "/" + info.slug, images: [{ url: info.image, width: 1536, height: 1024 }] },
  twitter: { card: "summary_large_image", title: info.title, description: info.description, images: [info.image] },
};
export default function Page() { return <CoachLanding info={info} />; }
