import type { Config } from "@netlify/functions";
import { confirmSubscriber } from "../lib/availability.mts";
import { problem, ok } from "../lib/problem.mts";

/**
 * Double opt-in for the pricing and availability pop-up (Mike, 21 Dec 2026).
 *
 * The pop-up's email has one "Tour Prices & Availability" button to /availability?c=<subscriber id>.<signature>.
 * That page's script POSTs the token here, and only then is the reader added to Postcards from the Kitchen.
 * Mail scanners that open links don't run the page's script, so they can't confirm anyone. No email address is
 * in the link. Answers JSON {ok:true|false}.
 */
const NEWS_FALLBACK = "204488616319124956"; // "Postcards from the Kitchen"

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export default async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  let t = "";
  try {
    const ct = req.headers.get("content-type") || "";
    t = ct.includes("application/json") ? String((await req.json())?.t || "") : String((await req.formData()).get("t") || "");
  } catch { /* falls through to the check */ }
  const id = await confirmSubscriber(t);
  if (!id) return json({ ok: false }, 400);
  const apiKey = Netlify.env.get("MAILERLITE_API_KEY");
  const group = Netlify.env.get("MAILERLITE_NEWS_GROUP_ID") || NEWS_FALLBACK;
  try {
    if (!apiKey) throw new Error("MAILERLITE_API_KEY not set");
    const r = await fetch(`https://connect.mailerlite.com/api/subscribers/${id}/groups/${group}`, {
      method: "POST", headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" }, signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`MailerLite ${r.status} ${(await r.text().catch(() => "")).slice(0, 300)}`);
  } catch (err) {
    await problem("avail-confirm: Postcards from the Kitchen confirm from the pricing email failed", err);
    return json({ ok: false }, 502);
  }
  ok("avail-confirm", {});
  return json({ ok: true });
};

export const config: Config = { path: "/api/avail-confirm" };
