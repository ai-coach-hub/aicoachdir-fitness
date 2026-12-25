import Connection from "./Connection";
import MemberDock from "@/components/MemberDock";
import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { SITE_ORIGIN } from "@/lib/siteUrl";
import "./globals.css";

import ChatKeyboard from "./ChatKeyboard";
import "./chat-mobile.css";

export const metadata: Metadata = {
  // The WWW host, not the apex: the apex answers 308 -> www, so a metadataBase
  // on the apex makes every canonical and social URL resolve to a redirect.
  metadataBase: new URL(SITE_ORIGIN),
  title: "AI Coach Directory",
  description: "Personalized AI coaching designed around you.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "AI Coach", statusBarStyle: "default" },
  icons: { apple: "/coach-180.png" },
  openGraph: {
    type: "website",
    url: SITE_ORIGIN,
    siteName: "AI Coach Directory",
    title: "AI Coach Directory",
    description: "Personalized AI coaching designed around you.",
    images: [
      {
        url: "/images/ai-coach-directory-logo.jpg",
        width: 1153,
        height: 1152,
        alt: "AI Coach Directory logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Coach Directory",
    description: "Personalized AI coaching designed around you.",
    images: ["/images/ai-coach-directory-logo.jpg"],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_ORIGIN}/#organization`,
      name: "KCB Integrative LLC",
      alternateName: "AI Coach Directory",
      url: SITE_ORIGIN,
      logo: `${SITE_ORIGIN}/images/ai-coach-directory-logo.jpg`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_ORIGIN}/#website`,
      url: SITE_ORIGIN,
      name: "AI Coach Directory",
      description: "Personalized AI coaching designed around you.",
      publisher: {
        "@id": `${SITE_ORIGIN}/#organization`,
      },
    },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ClerkProvider
          signInUrl="/fitness/login"
          signUpUrl="/fitness/signup"
          signInFallbackRedirectUrl="/fitness/chat"
          signUpFallbackRedirectUrl="/fitness/signup"
        >
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
            }}
          />
          <Connection /><ChatKeyboard />{children}
          <MemberDock />
        </ClerkProvider>
      </body>
    </html>
  );
}
