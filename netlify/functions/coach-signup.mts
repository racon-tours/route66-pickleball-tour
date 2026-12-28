import { crmCopy } from "../lib/crm-copy.mts";
import type { Context, Config } from "@netlify/functions";
import { useBase, randomToken, slugSuffix, validEmail, cleanMessage, firstName, depCode, isDep, depText, clientIp, turnstileOk, send, hasLink, listOrgs } from "../lib/rally.mts";
import { STATES, BLOCKED_STATES } from "../lib/clubs.mts";
import { type Coach, coachesOpen, addCoach, coachByMail, coachByCode, coachBySlug, coachStore, TERMS_VERSION, coachUrl, coachKitUrl } from "../lib/coach.mts";
import { welcomeEmail, teamEmail } from "../lib/coach-pages.mts";
import { holdCode } from "../lib/coach-code.mts";
import { problem, trap, ok } from "../lib/problem.mts";

/**
 * POST /api/coach-signup, the form on pickle.tours/coaches. Makes the coach's co-branded page and kit at once, opens a
 * card on 01 - Inbound › Needs Reply, and emails the coach their kit link. Closed in production until COACHES_OPEN=on.
 */
const INBOUND_NEEDS_REPLY = "6ab9b0a1ac0636ad79f5d3d0";
const HELD = new Set(["FL"]); // until counsel says a fee is OK there
const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });
const no = (error: string, status = 400) => json({ ok: false, error }, status);

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  if (!coachesOpen(ctx)) return new Response("Not found", { status: 404 });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await req.formData().catch(() => null);
  if (!form) return no("That didn't go through. Please try again.");
  const s = (k: string, max = 200) => String(form.get(k) ?? "").replace(/[<>]/g, "").trim().slice(0, max);
  if (s("bot-field")) { trap("coach-signup"); return json({ ok: true }); }

  const name = s("name", 80), email = s("email").toLowerCase(), phone = s("phone", 40), state = s("state", 2).toUpperCase();
  const teaches = s("teaches", 160), cert = s("cert", 160), bio = cleanMessage(s("bio", 700)), dep = depCode(s("departure", 10));
  const code = s("code", 20).toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!name || !validEmail(email) || !phone || !teaches || !cert || !bio) return no("Please fill in every required box.");
  if (!STATES[state]) return no("Please choose your state.");
  if (BLOCKED_STATES.has(state)) return no("Sorry, we can't accept coach sign-ups from Hawaii.");
  if (HELD.has(state)) {
    await problem(`coach-signup: ${name} <${email}>, ${phone}, wants to sign up from ${STATES[state]}; follow up by hand`);
    return no("We aren't signing up coaches in Florida online yet. We have your details and will be in touch.");
  }
  if (!isDep(dep)) return no("Please choose your group's departure.");
  if (!/^[A-Z0-9]{6,12}$/.test(code)) return no("Your code needs 6 to 12 letters or numbers.");
  if (hasLink(s("bio", 700))) return no("Please leave web links out of your introduction.");
  if (s("agree", 5) !== "yes") return no("Please tick the box to agree to the Coach Program Terms.");
  if (!(await turnstileOk(req, s("cf-turnstile-response", 2048)))) return no("The spam check didn't pass. Please try again.");
  if (await coachByMail(ctx, email)) return no("That email already has a coach page. Email mike@pickle.tours and we'll help.");
  if ((await coachByCode(ctx, code)) || (await listOrgs(ctx)).some((o) => o.rally_code?.code === code))
    return no("That code is taken. Please choose another.");
  if (/(500|750)$/.test(code)) return no("Codes ending in 500 or 750 are kept for clubs. Please choose another.");

  // The browser shrinks the photo to a JPEG first, so anything else is refused.
  const photo = form.get("photo");
  let bytes: ArrayBuffer | null = null;
  if (photo && typeof photo !== "string" && photo.size) {
    bytes = photo.size <= 2_000_000 ? await photo.arrayBuffer() : null;
    const h = new Uint8Array(bytes ?? new ArrayBuffer(0));
    if (!(h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff)) return no("That photo didn't work. Please try a different one.");
  }

  // Last check, because it keeps the code: a club, rally or ambassador may already use it.
  if ((await holdCode(code, email)) === "taken") return no("That code is taken. Please choose another.");

  const c = await saveSignup(ctx, { name, email, phone, state, teaches, cert, bio, dep, code, dupr: s("dupr", 20), expected: s("expected", 20) }, bytes,
    { version: TERMS_VERSION, ip: clientIp(req), ua: (req.headers.get("user-agent") ?? "").slice(0, 300) });
  return json({ ok: true, kit: coachKitUrl(c) });
};

/** Everything after the checks: the record, the photo, the Inbound card and the two emails. */
export async function saveSignup(ctx: any, f: Pick<Coach, "name" | "email" | "phone" | "state" | "teaches" | "cert" | "bio" | "dep" | "code" | "dupr" | "expected">,
  bytes: ArrayBuffer | null, terms: Omit<Coach["terms"], "at">): Promise<Coach> {
  const stem = f.name.normalize("NFKD").replace(/[^A-Za-z ]/g, "").trim().toLowerCase().replace(/\s+/g, "-").slice(0, 40) || "coach";
  let slug = stem.length >= 3 ? stem : `coach-${stem}`;
  while (await coachBySlug(ctx, slug)) slug = `${stem}-${slugSuffix(3)}`;

  const now = new Date().toISOString();
  const c: Coach = {
    ...f, token: randomToken(20), slug, first: firstName(f.name), photo: !!bytes, seats: 0, terms: { ...terms, at: now },
    created_at: now, updated_at: now,
  };
  if (bytes) await coachStore(ctx).set(`photo/${c.token}`, bytes);
  await addCoach(ctx, c);

  let card = "";
  const tk = Netlify.env.get("TRELLO_KEY"), tt = Netlify.env.get("TRELLO_TOKEN");
  if (ctx?.deploy?.context === "production" && tk && tt) {
    const desc = [`**Coach sign-up** from [pickle.tours/coaches](https://pickle.tours/coaches).`, ``,
      `Email: ${c.email} · Phone: ${c.phone} · State: ${STATES[c.state]}`, `Teaches at: ${c.teaches}`, `Certification: ${c.cert}`,
      `Departure: ${depText(c.dep)}`, `Expects: ${c.expected || "didn't say"}`, `Code: ${c.code}`, ``,
      `**Next:** check the certification and their insurance, then approve them on [work.pickle.tours](https://work.pickle.tours/#k/${c.slug}). Their page and code ${c.code} stay off until then.`].join("\n");
    const t = await fetch(`https://api.trello.com/1/cards?${new URLSearchParams({ key: tk, token: tt, idList: INBOUND_NEEDS_REPLY, pos: "top", name: `Coach: ${c.name}, ${c.teaches}`, desc })}`, { method: "POST" }).catch(() => null);
    if (t?.ok) card = ((await t.json()) as { shortUrl?: string }).shortUrl ?? "";
    else await problem(`coach-signup: Trello ${t?.status}`);
  }
  await send(ctx, welcomeEmail(c));
  await send(ctx, { ...teamEmail(c, card), to: Netlify.env.get("CLUB_ALERT_TO") || "mike@pickle.tours" });
  if (ctx?.deploy?.context === "production") await crmCopy("Coach", c.name, {
    Email: c.email, Phone: c.phone, State: STATES[c.state], "Teaches at": c.teaches, Certification: c.cert, Departure: depText(c.dep), Expects: c.expected,
    Code: c.code, Stage: "Signed up, waiting for Mike's approval",
  });
  ok("coach-signup", { code: c.code });
  return c;
}

export const config: Config = { path: "/api/coach-signup" };
