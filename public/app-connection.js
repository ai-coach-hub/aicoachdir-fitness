// Navigation fallback only. Never store member pages or replay requests.
const pages = new Set(["/","/dashboard","/fitness/chat","/life","/career","/progress","/reminders","/budget/tracker","/budget/coach","/budgeting/launch","/manage-subscription"]);
const offline = `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reconnect | AI Coach Directory</title>
<style>body{margin:0;display:grid;place-items:center;min-height:100dvh;background:#070e1c;color:#f5f7ff;font:18px/1.5 system-ui}main{padding:24px;max-width:24rem}small{color:#dbc0ff}h1{line-height:1.15}a{display:block;background:#d5afff;color:#151025;font-weight:700;border-radius:16px;text-align:center;padding:14px;text-decoration:none}</style>
<main><small>AI COACH DIRECTORY</small><h1>We couldn't connect</h1><p>Check your connection, then try again. You need internet access to open saved items and chat.</p><a href="">Try again</a></main></html>`;
self.addEventListener("fetch", event => {
  const r = event.request;
  if (r.method !== "GET" || r.mode !== "navigate") return;
  const url = new URL(r.url);
  if (url.origin !== self.location.origin || !pages.has(url.pathname)) return;
  if (url.search && !(url.pathname === "/fitness/chat" && url.search === "?view=workouts") && !(url.pathname === "/life" && url.search === "?goals=1") && !(url.pathname === "/budgeting/launch" && ["?destination=coach","?destination=tracker"].includes(url.search))) return;
  event.respondWith(fetch(r).catch(() => new Response(offline,{
    status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}
  })));
});
