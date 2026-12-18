import type { Context, Config } from "@netlify/functions";
import { useBase,
  Organizer, store, putOrg, getOrg, randomToken, slugSuffix, emailKey, validEmail, cleanMessage, firstName, depCode, isDep,
  turnstileOk, clientIp, send, NOTIFY_TO, rallyUrl, hasLink, isRateRally, codeRalliesOn, rallyCodeName, RATE_STEP,
} from "../lib/rally.mts";
import { kitEmail, kitAgainEmail, teamNewOrgEmail } from "../lib/rally-emails.mts";
import { messagePage } from "../lib/rally-pages.mts";
import { registerRally, lockRateDeparture, syncRallyCode } from "../lib/rally-code.mts";
import { trap, ok } from "../lib/problem.mts";

/**
 * POST /api/rally/start — the organizer form on /groups ("Get my rally kit").
 * Makes the organizer's rally page at once (route66pickleballtour.com/rally/<first-name>-<4 letters>), emails the
 * kit (page link, share links, flyer, ready-made post, private counts page) and tells hello@pickle.tours.
 * One rally page per email: filling in the form again just re-sends the kit (the note isn't changed, since
 * anyone could type someone else's email).
 */
const wantsJson = (req: Request) => (req.headers.get("accept") ?? "").includes("application/json");

function reply(req: Request, body: Record<string, unknown>, status = 200) {
  if (wantsJson(req)) return Response.json(body, { status, headers: { "cache-control": "no-store" } });
  if (body.ok) return messagePage("Your rally kit is on its way", "Check your email for your rally page, your flyer and a ready-made post.");
  return messagePage("That didn't go through", String(body.error ?? "Please try again."), status);
}

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await req.formData().catch(() => null);
  if (!form) return reply(req, { ok: false, error: "That didn't go through. Please try again." }, 400);
  const s = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);
  if (s("bot-field")) { trap("rally-start"); return reply(req, { ok: true }); } // honeypot, logged

  const name = s("name", 120).replace(/[<>]/g, ""), email = s("email").toLowerCase(), phone = s("phone", 40);
  // Only name, email and the rally-page message are required of an organizer (Mike, 16 Dec 2026); phone is optional.
  if (!name || !validEmail(email) || !s("rally_message", 600)) {
    return reply(req, { ok: false, error: "Please add your name, a valid email and a message for your rally page." }, 400);
  }
  if (s("terms", 5) !== "yes") return reply(req, { ok: false, error: "Please tick the box to accept the Group Organizer Program Terms." }, 400);
  if (hasLink(s("rally_message", 600))) {
    return reply(req, { ok: false, error: "Please leave web links out of your note. Your rally page can't show them." }, 400);
  }
  // One departure per new rally (Mike, 18 Dec 2026: "Switch to one date"); a single "departure" from an older copy of
  // the form still counts.
  const deps = [...new Set([...form.getAll("departures"), form.get("departure")].map((x) => depCode(String(x ?? "").slice(0, 10))).filter(isDep))].sort();
  // Someone who has already booked can start a rally on their own departure (Mike, 18 Dec 2026: "we can onboard new
  // bookings to start a rally also"); the rally then travels on that one date.
  if (deps.length !== 1) {
    return reply(req, { ok: false, error: s("booked", 20) === "Yes"
      ? "Since you've already booked, please pick the departure you booked. Your rally travels on that date."
      : "Please pick your group's departure. Your rally travels together on that one date." }, 400);
  }
  if (!(await turnstileOk(req, s("cf-turnstile-response", 2048)))) {
    return reply(req, { ok: false, error: "The spam check didn't pass. Please try again." }, 400);
  }

  const st = store(ctx);
  const ek = await emailKey(email);
  const existing = await st.get(`orgmail/${ek}`);
  if (existing) {
    const o = await getOrg(ctx, String(existing));
    if (o) {
      await send(ctx, kitAgainEmail(o));
      return reply(req, { ok: true, existing: true });
    }
  }

  const first = firstName(name);
  const base = first.normalize("NFKD").replace(/[^A-Za-z]/g, "").toLowerCase().slice(0, 20) || "group";
  let slug = "";
  for (let i = 0; i < 8 && !slug; i++) {
    const c = `${base}-${slugSuffix(4)}`;
    if (!(await st.get(`slug/${c}`))) slug = c;
  }
  if (!slug) return reply(req, { ok: false, error: "That didn't go through. Please try again." }, 500);

  const now = new Date().toISOString();
  const o: Organizer = {
    token: randomToken(20), slug, name, first, email, phone,
    message: cleanMessage(s("rally_message", 600)),
    departure_prefs: deps.length ? deps : undefined,
    booked: s("booked", 20), size: s("size", 30), ip: clientIp(req) || undefined,
    groups: {}, terms_accepted_at: now, created_at: now, updated_at: now,
  };
  // One public code for the whole rally (Mike, 18 Dec 2026), from go-live; it starts at the first step.
  if (codeRalliesOn(ctx)) { o.kind = "code"; o.rally_code = { code: rallyCodeName(o), amount: RATE_STEP }; }
  await putOrg(ctx, o);
  await st.set(`slug/${slug}`, o.token);
  await st.set(`orgmail/${ek}`, o.token);

  await registerRally(o); // the organizer's row and group code on the Group Organizers sheet
  if (o.kind === "code") {
    // The rally travels on its one date from the start; its code is made live (or the team is asked to) before the kit
    // goes, so the kit can say whether it works yet.
    await lockRateDeparture(ctx, o, deps[0], "");
    await syncRallyCode(ctx, o, false);
    const sentK = await send(ctx, kitEmail(o));
    await send(ctx, { ...teamNewOrgEmail(o), to: NOTIFY_TO() });
    return reply(req, { ok: true, url: rallyUrl(o), emailed: sentK });
  }
  // A rate rally with one date travels on it from the start, so everyone can go ahead and book: the organizer gets
  // their own code now (none if they've already booked), and every friend gets one when they sign up.
  const sent = await send(ctx, kitEmail(o));
  if (isRateRally(o) && deps.length === 1) await lockRateDeparture(ctx, o, deps[0], "");
  await send(ctx, { ...teamNewOrgEmail(o), to: NOTIFY_TO() });
  return reply(req, { ok: true, url: rallyUrl(o), emailed: sent });
};

export const config: Config = { path: "/api/rally/start" };
