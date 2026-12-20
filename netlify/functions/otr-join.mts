import type { Config } from "@netlify/functions";
import { otrSubscriber } from "../lib/availability.mts";
import { problem, ok } from "../lib/problem.mts";

/**
 * On the Road button in the "Today's seats and prices" email (Mike, 20 Dec 2026).
 *
 * The email links each reader to /api/otr-join?t=<subscriber id>.<signature> (written into their avail_otr_link
 * field at signup, lib/availability.mts). GET shows a one-button page; only the POST from that button adds them to
 * the On the Road group, so mail scanners that open links can't sign anyone up. No email address is in the link.
 */
const OTR_FALLBACK = "204621344764069579"; // "On the Road (Route 66 email series)"
const THANKS = "/thanks.html?for=ontheroad";

const page = (t: string) => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="robots" content="noindex, nofollow">
<title>Start On the Road | Route 66 Pickleball Tour</title>
<link rel="icon" href="/logo.png">
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;700&family=Barlow+Condensed:wght@700&family=Passion+One:wght@700&display=swap" rel="stylesheet">
<style>
body{margin:0;font-family:'Atkinson Hyperlegible Next',system-ui,-apple-system,'Segoe UI',sans-serif;background:#FEEFD0;color:#2E2925;
  display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}
main{max-width:520px;background:#fff;border-radius:24px;padding:36px 28px;text-align:center;box-shadow:0 10px 30px rgba(120,70,20,.2)}
h1{font-family:'Passion One','Arial Black',sans-serif;color:#D40000;font-size:2.2rem;line-height:1.1;margin:.2em 0 .4em}
p{font-size:1.05rem;line-height:1.6;margin:0 0 1em}
button{font-family:'Barlow Condensed','Arial Narrow',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:1.25rem;
  background:#0135A4;color:#fff;border:0;border-radius:40px;padding:16px 32px;cursor:pointer;width:100%}
a{color:#0135A4}
</style></head><body><main>
<img src="/logo.png" alt="Route 66 Pickleball Tour" width="120" style="margin:0 auto">
<h1>Take the whole tour by email</h1>
<p>On the Road is 12 daily emails, one for each day of the Route 66 Pickleball Tour: the hotels, the landmarks and the resorts, day by day.</p>
<form method="POST" action="/api/otr-join"><input type="hidden" name="t" value="${t.replace(/[^A-Za-z0-9._-]/g, "")}">
<button type="submit">Start On the Road</button></form>
<p style="font-size:.9rem;margin-top:1em">Unsubscribe anytime. <a href="/">Back to the tour</a></p>
</main></body></html>`;

export default async (req: Request) => {
  if (req.method === "GET") {
    const t = new URL(req.url).searchParams.get("t") || "";
    if (!(await otrSubscriber(t))) return Response.redirect(new URL("/#on-the-road", req.url), 303);
    return new Response(page(t), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  }
  if (req.method !== "POST") return new Response(null, { status: 405 });
  let t = "";
  try { t = String((await req.formData()).get("t") || ""); } catch { /* falls through to the check */ }
  const id = await otrSubscriber(t);
  if (!id) return Response.redirect(new URL("/#on-the-road", req.url), 303);
  const apiKey = Netlify.env.get("MAILERLITE_API_KEY");
  const group = Netlify.env.get("MAILERLITE_OTR_GROUP_ID") || OTR_FALLBACK;
  try {
    if (!apiKey) throw new Error("MAILERLITE_API_KEY not set");
    const r = await fetch(`https://connect.mailerlite.com/api/subscribers/${id}/groups/${group}`, {
      method: "POST", headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" }, signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`MailerLite ${r.status} ${(await r.text().catch(() => "")).slice(0, 300)}`);
  } catch (err) {
    await problem("otr-join: On the Road sign-up from the availability email failed", err);
    return Response.redirect(new URL(THANKS + "&status=error", req.url), 303);
  }
  ok("otr-join", {});
  return Response.redirect(new URL(THANKS, req.url), 303);
};

export const config: Config = { path: "/api/otr-join" };
