import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { problem } from "../lib/problem.mts";

/**
 * Daily self-check (Mike, 14 Dec 2026: "make sure we've got checks in place to make sure these things are working").
 * Runs every morning at 7:00 Central. It only reads: no sign-ups, no emails to anyone, nothing changed. Each check that
 * fails sends one "Website problem" email (lib/problem.mts); when everything passes nothing is sent, only a log line.
 * The weekly test with test people (real forms, real emails, then clean-up) is separate and covers what reads can't.
 */
const SITE = "https://route66pickleballtour.com";
const ML = "https://connect.mailerlite.com/api";

type Check = [name: string, run: () => Promise<string | null>]; // null = pass, text = what's wrong

const get = (url: string, init: RequestInit = {}) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(15000) }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }) as any as Response);

const checks: Check[] = [
  ["Info session dates (Zoom)", async () => {
    const r = await get(`${SITE}/api/webinar?kind=info-session`);
    if (!r.ok) return `the sign-up widget's date list answered ${r.status}`;
    const j: any = await r.json().catch(() => ({}));
    return j.sessions?.length ? null : "the sign-up widget has no upcoming dates to offer";
  }],
  ["Info session widget on pickle.tours", async () => {
    const r = await get("https://pickle.tours/webinars/widget.js");
    if (!r.ok) return `widget.js answered ${r.status}`;
    const t = await r.text();
    if (!t.includes('name="pdt_hp"') || t.includes('name="website"')) return "widget.js is not the fixed version (spam box name changed back?)";
    return t.includes("route66pickleballtour.com/api/webinar") ? null : "widget.js no longer posts to the sign-up function";
  }],
  ["MailerLite sign-up groups", async () => {
    const key = Netlify.env.get("MAILERLITE_API_KEY");
    if (!key) return "MAILERLITE_API_KEY is not set";
    const ids = {
      brochure: Netlify.env.get("MAILERLITE_GROUP_ID"),
      "On the Road": Netlify.env.get("MAILERLITE_OTR_GROUP_ID") || "204621344764069579",
      news: Netlify.env.get("MAILERLITE_NEWS_GROUP_ID") || "204488616319124956",
    };
    const bad: string[] = [];
    for (const [n, id] of Object.entries(ids)) {
      if (!id) { bad.push(`${n} group id not set`); continue; }
      const r = await get(`${ML}/groups/${id}`, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
      if (r.status === 404) {
        // single-group read isn't in every API version: fall back to the list
        const l = await get(`${ML}/groups?limit=100`, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
        const j: any = await l.json().catch(() => ({}));
        if (!(j.data ?? []).some((g: any) => String(g.id) === String(id))) bad.push(`${n} group is missing`);
      } else if (!r.ok) bad.push(`${n} group check answered ${r.status}`);
    }
    return bad.length ? bad.join("; ") : null;
  }],
  ["MailerLite → club Trello webhook", async () => {
    const key = Netlify.env.get("MAILERLITE_API_KEY");
    const r = await get(`${ML}/webhooks`, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
    if (!r.ok) return `webhook list answered ${r.status}`;
    const j: any = await r.json().catch(() => ({}));
    const h = (j.data ?? []).find((w: any) => String(w.url).includes("/api/club-ml-hook"));
    if (!h) return "the webhook is gone";
    if (!h.enabled || h.is_blocked) return "the webhook is switched off or blocked by MailerLite";
    return h.response_code && h.response_code >= 400 ? `its last call got ${h.response_code}` : null;
  }],
  ["Trello", async () => {
    const k = Netlify.env.get("TRELLO_KEY"), t = Netlify.env.get("TRELLO_TOKEN");
    if (!k || !t) return "TRELLO_KEY / TRELLO_TOKEN not set";
    const r = await get(`https://api.trello.com/1/members/me?fields=username&key=${k}&token=${t}`);
    return r.ok ? null : `Trello sign-in answered ${r.status} (token expired?)`;
  }],
  ["Spam check and email keys", async () => {
    const miss = ["TURNSTILE_SECRET", "RESEND_API_KEY", "ZOOM_CLIENT_ID", "ZOOM_CLIENT_SECRET", "ZOOM_ACCOUNT_ID"].filter((n) => !Netlify.env.get(n));
    return miss.length ? `not set: ${miss.join(", ")}` : null;
  }],
  ["WeTravel booking pages", async () => {
    // The home page's Book buttons go to book.pickle.tours trip pages (WeTravel, 15 Dec 2026).
    const r = await get("https://book.pickle.tours/trips/route-66-pickleball-tour-westbound-oct-3-13-2027-pickle-dot-tours-9003825910");
    return r.ok ? null : `book.pickle.tours answered ${r.status || "nothing"}, so the Book buttons may lead nowhere`;
  }],
  ["Club kit and phone services", async () => {
    const bad: string[] = [];
    for (const u of ["https://kit.pickle.tours/", "https://phone.pickle.tours/"]) {
      const r = await get(u);
      if (r.status === 0 || r.status >= 500) bad.push(`${new URL(u).host} answered ${r.status || "nothing"}`);
    }
    return bad.length ? bad.join("; ") : null;
  }],
  ["Test sign-up clean-up", async () => {
    const { blobs } = await getStore("webinar-tests").list();
    return blobs.length > 5 ? `${blobs.length} test sign-ups are still waiting to be cancelled in Zoom` : null;
  }],
];

export default async () => {
  const failed: string[] = [];
  for (const [name, run] of checks) {
    const why = await run().catch((e) => `the check crashed: ${(e as Error).message}`);
    if (why) failed.push(`${name}: ${why}`);
  }
  if (!failed.length) { console.log("site-health ok", checks.length); return; }
  await problem(`site-health: ${failed.length} daily check${failed.length === 1 ? "" : "s"} failed`, "\n- " + failed.join("\n- "));
};

export const config: Config = { schedule: "0 13 * * *" }; // 7:00 am Central in winter, 8:00 am in summer
