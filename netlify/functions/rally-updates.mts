import type { Context, Config } from "@netlify/functions";
import { useBase, orgBySlug, validEmail, turnstileOk, send, isCodeRally, esc, firstName, emailKey } from "../lib/rally.mts";
import { weeklyOn, weeklySubscribe, weeklyUnsubscribe, updatesSig, followEmail } from "../lib/rally-weekly.mts";
import { messagePage } from "../lib/rally-pages.mts";
import { trap } from "../lib/problem.mts";

/**
 * Weekly rally updates (lib/rally-weekly.mts).
 *   POST /api/rally/updates                  the "Get weekly updates" box on a rally page: slug, name, email
 *   GET  /api/rally/unsubscribe?r=&u=&s=     the unsubscribe link: shows a button, so a mail scanner that opens links
 *                                            can't unsubscribe anyone
 *   POST /api/rally/unsubscribe?r=&u=&s=     that button, and the one-click unsubscribe in Gmail and Apple Mail
 * Unsubscribe sits under /api/ because club-page.mts answers every one-word address on the live site.
 */
const json = (b: Record<string, unknown>, status = 200) => Response.json(b, { status, headers: { "cache-control": "no-store" } });

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  const url = new URL(req.url);

  if (url.pathname === "/api/rally/unsubscribe") {
    const o = await orgBySlug(ctx, (url.searchParams.get("r") ?? "").toLowerCase());
    const u = url.searchParams.get("u") ?? "", s = url.searchParams.get("s") ?? "";
    if (!o || !/^[a-f0-9]{64}$/.test(u) || s !== (await updatesSig(o, u))) {
      return messagePage("That link doesn't work", "Please use the unsubscribe link in your latest email, or email hello@pickle.tours and we'll take care of it.", 404);
    }
    if (req.method === "POST") {
      await weeklyUnsubscribe(ctx, o, u);
      return messagePage("You're unsubscribed", `You won't get any more weekly updates on ${esc(o.first)}&rsquo;s rally.`);
    }
    if (req.method !== "GET") return new Response("Method not allowed", { status: 405 });
    return messagePage("Stop the weekly updates?", `<form method="POST" action="${esc(url.pathname + url.search)}"><button class="cta" type="submit">Unsubscribe from ${esc(o.first)}&rsquo;s rally</button></form>`);
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!weeklyOn()) return json({ ok: false, error: "Weekly updates aren't open yet." }, 404);
  const form = await req.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "That didn't go through. Please try again." }, 400);
  const v = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);
  if (v("bot-field")) { trap("rally-updates"); return json({ ok: true }); }
  const o = await orgBySlug(ctx, v("slug", 60).toLowerCase());
  if (!o || !isCodeRally(o)) return json({ ok: false, error: "We couldn't find this rally. Please check the link." }, 404);
  const email = v("email").toLowerCase(), name = v("name", 120).replace(/[<>]/g, "");
  if (!name || !validEmail(email)) return json({ ok: false, error: "Please add your first name and a valid email." }, 400);
  if (!(await turnstileOk(req, v("cf-turnstile-response", 2048)))) return json({ ok: false, error: "The spam check didn't pass. Please try again." }, 400);
  // The same answer either way, so the form can't be used to find out who is on a rally's list.
  if ((await weeklySubscribe(ctx, o, email, name)) === "new" && (await emailKey(email)) !== (await emailKey(o.email))) {
    await send(ctx, await followEmail(o, email, firstName(name)));
  }
  return json({ ok: true });
};

export const config: Config = { path: ["/api/rally/updates", "/api/rally/unsubscribe"] };
