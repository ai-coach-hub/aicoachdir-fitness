import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

function loginDestination(pathname: string) {
  if (pathname === "/budget/tracker") return "budget-tracker";
  return "budget-coach";
}

export default clerkMiddleware(async (auth, request) => {
  const pathname = request.nextUrl.pathname;

  // Career preview exposes only its own endpoints and Clerk sign-in.
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "feature/career-coach-sandbox-20261209") {
    if (request.headers.has("next-action")) return new NextResponse(null, {status: 404});
    if (pathname === "/") return NextResponse.redirect(new URL("/career", request.url));
    if (pathname === "/career" || pathname === "/api/career/chat" || pathname === "/api/career/plan" || pathname === "/sign-in" || pathname.startsWith("/sign-in/") || pathname.startsWith("/__clerk/")) return;
    return new NextResponse("Private Career Coach preview.", {status: 404});
  }

  // This pricing preview is read-only; deny account and billing handlers.
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "feature/prepaid-memberships-20261208") {
    if (pathname === "/membership-preview" || pathname === "/api/billing/prepaid-preview") return;
    if (pathname === "/") return NextResponse.redirect(new URL("/membership-preview", request.url));
    return new NextResponse("Read-only membership pricing preview.", {status: 404});
  }

  if (!pathname.startsWith("/budget/")) return;

  const { userId } = await auth();
  if (userId) return;

  if (pathname.startsWith("/budget/api/")) {
    return NextResponse.json(
      { ok: false, error: "Member login is required." },
      { status: 401 },
    );
  }

  const loginUrl = new URL("/fitness/login", request.url);
  loginUrl.searchParams.set("destination", loginDestination(pathname));
  return NextResponse.redirect(loginUrl);
});

export const config = {
  matcher: [
    "/budget/api/:path*",
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
