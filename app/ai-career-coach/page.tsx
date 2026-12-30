import { trialsEnabled } from "@/lib/coachTrial";
import { careerLive } from "@/lib/careerCoachAccess";
import type { Metadata } from "next";
import CoachLanding, { type CoachInfo } from "@/components/CoachLanding";

export const dynamic = "force-dynamic";

const info: CoachInfo = {
  "slug": "ai-career-coach",
  "label": "AI COACHING FOR CAREER",
  "image": "/images/ai-coaching-for-career.jpg",
  "intro": "Bring a job description and a few examples of your work. Practice answering follow-up questions and revise your résumé for the role. Leave out contact information and confidential employer details.",
  "cta": "Open Career Coach",
  "href": "/career",
  "tool": "Explore Membership",
  "toolHref": "/",
  "features": [
    [
      "Run a mock interview",
      "Ask for one question at a time. After each answer, ask which details were clear and where a hiring manager might want more evidence."
    ],
    [
      "Tailor a résumé bullet",
      "Match one job requirement to something you have done. Describe your action and its result without inventing numbers or credentials."
    ],
    [
      "Prepare questions for the interviewer",
      "Pick a responsibility from the posting and ask what success would look like in the first 90 days."
    ]
  ],
  "example": "I am interviewing for my first management role. Ask about a time I resolved a conflict, then help me make my answer more specific.",
  "limit": "Career coaching cannot guarantee an interview or job offer.",
  "title": "AI Career Coach for Interviews and Résumés",
  "description": "Practice interview questions one at a time, turn real work examples into clear answers and tailor résumé bullets to a job description.",
  "guide": [
    "How do I answer “Tell me about a time you led a team”?",
    "Choose a moment when your decision changed the outcome. Describe the situation and your responsibility briefly, then explain what you did and what changed. For example, “When two shifts missed handoffs, I introduced a shared checklist. Both teams used it to flag unfinished orders before leaving.” Use details you can verify from your own experience."
  ]
};
const searchTitle = trialsEnabled() ? "AI Career Coach | 7-Day Free Trial" : info.title;
const summary = trialsEnabled() ? "Practice interviews, improve résumé bullets and organize your career goals. New members get 7 days free with 30 shared messages. No card required." : info.description;
export const metadata: Metadata = {
  title: searchTitle + " | AI Coach Directory",
  description: summary,
  alternates: { canonical: "/" + info.slug },
  openGraph: { type: "website", title: searchTitle, description: summary, url: "/" + info.slug, images: [{ url: info.image, width: 1536, height: 1024 }] },
  twitter: { card: "summary_large_image", title: searchTitle, description: summary, images: [info.image] },
};
export default function Page() { return <CoachLanding info={careerLive() ? info : {
    ...info, intro: "Career Coach is currently a preview. Try the practice exercise below while member access is unavailable.",
    href: "#practice", cta: "See Interview Exercise",
  }} />; }
