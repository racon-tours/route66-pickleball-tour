import type { Context, Config } from "@netlify/functions";
import {
  ClubRecord, putClub, store, isProduction, isFree, slugProblem, codeProblem, normCodePrefix, SITE,
  TERMS_VERSION, html, STATES, BLOCKED_STATES, HELD_STATES, BENEFIT_ONLY_STATES, PLANS, type Plan, PICKLE, clientIp,
} from "../lib/clubs.mts";
import { registerPage, registeredPage, notFound } from "../lib/pages.mts";
import { problem, trap, ok } from "../lib/problem.mts";

/**
 * Self-serve club registration (step B of club onboarding).
 *
 *   Main path (30 Nov 2026): the public landing page pickle.tours/clubs carries this same form and posts here
 *           with from=pickle.tours; on success the browser goes to pickle.tours/clubs-thanks. One step does it all:
 *           short name (link + code), address, contact, agreement, and the MailerLite subscriber with its
 *           club_name / club_code / club_link fields. The Trello card it opens is what triggers the promo kit:
 *           the hourly "Club kit production" scheduled task copies the Canva flyer + email graphic, fills them,
 *           files PDF/PNG in Drive and comments the links on the card.
 *   Step A  (older path) Club or pro joins the "Pickle Dot Tours — Club Affiliates" MailerLite list; the welcome
 *           email's "Register for referral commission" button links to /clubs/register?email=<their email>.
 *   Step B  GET /clubs/register shows the form; POST /api/club-signup saves it:
 *             - one short name makes both the link (route66pickleballtour.com/<name>) and the code (<NAME>500)
 *             - club address and contact details (they become the Tour Amigo partner record)
 *             - agreement to the Club Referral Agreement (signer, title, time, IP, version)
 *           The club is saved as active (its link works), the MailerLite subscriber is tagged with the code,
 *           a card opens on Trello "Club Affiliates → Active" and Mike gets an email.
 *   Step C  Claude adds the partner and creates the code in Tour Amigo (club-partner-onboarding skill), then
 *           moves the card to Onboarded; the Mac sync (~/dev/pickle-ops/clubs/clubs.py) then emails the kit.
 *
 * BLOCKED_STATES (HI): "not available in your state yet" page; nothing is saved, Mike gets an email to follow up.
 * HELD_STATES (none now; FL cleared 19 Nov 2026): saved as "held" — the name and code are reserved but the link stays off and no kit goes out
 * until the state registration clears; the Trello card is marked HOLD.
 */

const registrationOpen = (ctx: Context) =>
  !isProduction(ctx) || Netlify.env.get("CLUB_REGISTRATION_OPEN") === "true";

const ML = "https://connect.mailerlite.com/api";
const ML_GROUP = "Pickle Dot Tours — Club Affiliates";
const ML_FORM = "https://assets.mailerlite.com/jsonp/2737371/forms/203232587911529667/subscribe"; // Club & Pro Partners form (double opt-in)
const TRELLO_ACTIVE_LIST = "6adae72f79e9a73bc71cd928"; // Club Affiliates → Active
const CLUB_PIPELINE_BOARD = "6adae7249e2c77f050ef0bab"; // Club Pipeline board (outreach cards live here)
// Hosts too generic to identify a club by (a Facebook page, a link page, a free site builder).
const GENERIC_HOSTS = /(^|\.)(facebook\.com|fb\.com|instagram\.com|linktr\.ee|google\.com|sites\.google\.com|wixsite\.com|squarespace\.com|godaddysites\.com|weebly\.com|playbypoint\.com|courtreserve\.com|pickleheads\.com|places\.singleplatform\.com)$/i;

/** Mike, 8 Dec 2026: a club that signs up after cold outreach already has a card on Club Pipeline.
 * Find it by website host or contact email so the sign-up lands on that card instead of a duplicate. */
async function findOutreachCard(tk: string, tt: string, website: string, email: string) {
  let host = "";
  try { host = website ? new URL(website).hostname.replace(/^www\./i, "").toLowerCase() : ""; } catch { host = ""; }
  if (GENERIC_HOSTS.test(host)) host = "";
  const em = (email || "").toLowerCase();
  if (!host && !em) return null;
  const q = new URLSearchParams({ key: tk, token: tt, fields: "name,desc", filter: "open" });
  const r = await fetch(`https://api.trello.com/1/boards/${CLUB_PIPELINE_BOARD}/cards?${q}`);
  if (!r.ok) { await problem(`club-signup: Trello search ${r.status}`); return null; }
  const cards = (await r.json()) as { id: string; name: string; desc: string }[];
  const hostRe = host ? new RegExp(`(^|[^a-z0-9.-])(www\\.)?${host.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9-]|\\.[a-z0-9])`, "i") : null;
  for (const c of cards) {
    const hay = `${c.name}\n${c.desc}`;
    if (/self-signup/.test(hay)) continue; // already a sign-up card
    if ((hostRe && hostRe.test(hay)) || (em && hay.toLowerCase().includes(em))) return c;
  }
  return null;
}
const PICKLE_THANKS = "https://pickle.tours/clubs-thanks"; // the pickle.tours/clubs form posts here with from=pickle.tours
const redirect = (to: string) => new Response(null, { status: 303, headers: { Location: to } });

async function ml(path: string, init: RequestInit = {}) {
  const key = Netlify.env.get("MAILERLITE_API_KEY");
  if (!key) throw new Error("MAILERLITE_API_KEY not set");
  const res = await fetch(ML + path, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`MailerLite ${path} ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

async function mlGroupId(): Promise<string> {
  const groups = await ml(`/groups?filter[name]=${encodeURIComponent(ML_GROUP)}&limit=50`);
  const g = groups.data?.find((x: any) => x.name === ML_GROUP);
  if (g) return g.id;
  return (await ml(`/groups`, { method: "POST", body: JSON.stringify({ name: ML_GROUP }) })).data.id;
}

async function ensureField() {
  const fields = await ml(`/fields?limit=100`); // keyword filter matches field names, not keys, so list them all
  if (!fields.data?.some((f: any) => f.key === "referral_club")) {
    await ml(`/fields`, { method: "POST", body: JSON.stringify({ name: "Referral Club", type: "text" }) });
  }
}

export interface Signup {
  club_name: string; short: string; contact_name: string; contact_title: string; email: string; phone: string;
  address_1: string; city: string; state: string; zip: string; website: string; plan: string;
}

const blank = (email = "", short = ""): Signup => ({
  club_name: "", short, contact_name: "", contact_title: "", email, phone: "",
  address_1: "", city: "", state: "", zip: "", website: "", plan: "",
});

async function submit(req: Request, ctx: Context) {
  const form = await req.formData().catch(() => null);
  if (!form) return html(notFound(), 400);
  if (String(form.get("bot-field") ?? "")) { trap("club-signup"); return html(registeredPage(), 200); } // honeypot, logged
  const s = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);
  const v: Signup = {
    club_name: s("club_name", 120), short: s("short", 30), contact_name: s("contact_name", 120),
    contact_title: s("contact_title", 120), email: s("email", 200).toLowerCase(), phone: s("phone", 40),
    address_1: s("address_1", 200), city: s("city", 80), state: s("state", 2).toUpperCase(), zip: s("zip", 10),
    website: s("website", 200), plan: s("plan", 20),
  };
  const fromPickle = s("from", 20) === "pickle.tours";
  const open = registrationOpen(ctx);
  if (!open) return html(registerPage(v, false), 403);
  const fail = (msg: string) => html(registerPage(v, true, msg), 422);

  if (!v.club_name) return fail("Please add your club's name.");
  // The state is back on the pickle.tours form (18 Dec 2026) only to apply the Florida plan rule below.
  if (v.state && !STATES[v.state]) return fail("Please pick your club's state.");
  if (fromPickle && !v.state) return fail("Please pick your club's state.");
  if (v.state && BLOCKED_STATES.has(v.state)) {
    await alertMike(ctx, `Club registration from ${STATES[v.state]} needs you: ${v.club_name || "(no name)"}`,
      `${v.club_name} (${v.state}) tried to register for the club referral program. Registration is closed in ${STATES[v.state]}, so nothing was saved and they were told we'll be in touch.\n\n` +
      `Contact: ${v.contact_name}, ${v.contact_title}\nEmail: ${v.email}\nPhone: ${v.phone}\nState: ${v.state}\nWebsite: ${v.website}\nShort name asked for: ${v.short}`, v.email);
    return html(registerPage(v, true, undefined, true), 200);
  }
  const held = !!v.state && HELD_STATES.has(v.state);
  // Plan choice (Mike, 18 Dec 2026). Older forms with no plan field register as referral, as before.
  if (fromPickle && !v.plan) return fail("Please choose your club's plan.");
  const plan: Plan = v.plan === "benefit" ? "benefit" : "referral";
  if (v.state && BENEFIT_ONLY_STATES.has(v.state) && plan !== "benefit") {
    return fail(`Clubs in ${STATES[v.state]} can choose the $750 member benefit only, with no referral fee.`);
  }
  const P = PLANS[plan];
  const pre = normCodePrefix(v.short);
  const slug = pre.toLowerCase();
  const code = pre + P.suffix;
  const cp = codeProblem(pre) ?? slugProblem(slug);
  if (cp) return fail(`Short name: ${cp}`);
  if (!v.contact_name || !v.contact_title) return fail("Please add your name and title.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return fail("Please add a valid email.");
  if (v.phone.replace(/\D/g, "").length < 10) return fail("Please add a phone number with area code.");
  if (!/^(https?:\/\/)?[^\s.]+\.[^\s]+$/i.test(v.website)) return fail("Please add your club's website.");
  if (s("agree") !== "yes") return fail("Please agree to the Club Referral Agreement.");
  if (!(await isFree(ctx, "slug", slug)) || !(await isFree(ctx, "code", code))) {
    return fail(`${pre} is already taken by another club. Try another short name.`);
  }

  const token = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const now = new Date().toISOString();
  const website = v.website && !/^https?:\/\//i.test(v.website) ? `https://${v.website}` : v.website;
  const rec: ClubRecord = {
    token, club_name: v.club_name, city: v.city, state: v.state,
    contact_name: v.contact_name, contact_email: v.email, website: website || undefined,
    suggested_slug: slug, suggested_code: code, status: held ? "held" : "active", created_at: now, updated_at: now,
    address_1: v.address_1, zip: v.zip, phone: v.phone, contact_title: v.contact_title,
    meta: { source: "self-signup" },
    registration: {
      slug, code, terms_version: TERMS_VERSION, signer_name: v.contact_name, signer_title: v.contact_title,
      signer_email: v.email, agreed_at: now, agreed_ip: clientIp(req),
      mailerlite_optin: true, plan,
    },
  };
  const st = store(ctx);
  await st.set(`slug/${slug}`, token);
  await st.set(`code/${code}`, token);

  // MailerLite: submit through the "Club & Pro Partners" form, not the API, so the club gets that form's own
  // confirmation email (club wording; the API one is shared with guests and advisors). Mike, 30 Nov 2026.
  // The remaining fields are written by club-ml-hook once the club confirms.
  try {
    const fd = new URLSearchParams({
      "fields[email]": v.email, "fields[name]": v.contact_name, "fields[club_name]": v.club_name,
      "fields[club_code]": code, "fields[club_link]": `${SITE}/${slug}`, "fields[signup_source]": "pickle.tours/clubs",
      "ml-submit": "1", "anticsrf": "true",
    });
    const r = await fetch(ML_FORM, { method: "POST", body: fd });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) throw new Error(`form ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
    rec.registration!.mailerlite_ok = true;
  } catch (e) {
    await problem("club-signup: MailerLite", e);
    rec.registration!.mailerlite_ok = false;
  }

  // Trello card on Club Affiliates → Active. Everything Tour Amigo needs is on it.
  const tk = Netlify.env.get("TRELLO_KEY"), tt = Netlify.env.get("TRELLO_TOKEN");
  const desc = [
    `**${v.club_name}** · self-signup ${now.slice(0, 10)}`,
    ``,
    `**Link:** route66pickleballtour.com/${slug}`,
    `**Plan:** ${plan === "benefit" ? "Member benefit only" : "Referral"} (${P.label})`,
    `**Code:** ${code} ($${P.amount} off per person)`,
    ``,
    `**Contact:** ${v.contact_name}, ${v.contact_title}`,
    `**Email:** ${v.email}`,
    `**Phone:** ${v.phone}`,
    `**Address:** take from the club's website`,
    `**Website:** ${website || "(none given)"}`,
    `**State:** ${v.state ? STATES[v.state] : "(not given)"}`,
    ``,
    `Agreed to the Club Referral Agreement v${TERMS_VERSION} on ${now.slice(0, 16).replace("T", " ")} UTC.`,
    `MailerLite tag: ${rec.registration!.mailerlite_ok ? "done" : "FAILED — check"}`,
    `**Email confirmed:** not yet. A comment appears on this card when they click the confirm link; the kit email only reaches them after that.`,
    `Promo kit: the flyer + email graphic are made automatically and go to the club by MailerLite once they confirm their email. Moving this card does not send anything.`,
    ``,
    held
      ? `**ON HOLD (${v.state}):** link is off and no kit goes out until our ${STATES[v.state]} seller-of-travel registration clears. Then run \`clubs.py release ${v.state}\` on the Mac.`
      : `**Next:** nothing. Once they confirm their email, the club-kit Worker makes the kit and creates ${code} ($${P.amount} off per person) in WeTravel.`,
  ].join("\n");
  if (tk && tt && isProduction(ctx)) {
    try {
      const name = `${held ? `HOLD (${v.state}) · ` : ""}${v.club_name} — ${code}`;
      const prior = await findOutreachCard(tk, tt, website, v.email).catch(() => null);
      if (prior) {
        // Reuse the outreach card: sign-up details on top, the outreach notes kept underneath.
        const merged = `${desc}\n\n---\n**Outreach before sign-up (was \"${prior.name}\"):**\n${prior.desc}`.slice(0, 16000);
        const q = new URLSearchParams({ key: tk, token: tt, idList: TRELLO_ACTIVE_LIST, pos: "top", name, desc: merged });
        const r = await fetch(`https://api.trello.com/1/cards/${prior.id}?${q}`, { method: "PUT" });
        if (r.ok) {
          rec.trello_card_id = prior.id;
          const cq = new URLSearchParams({ key: tk, token: tt,
            text: `${v.club_name} signed up ${now.slice(0, 10)} (code ${code}). This outreach card was matched by its website or email and moved here, so there's no second card.` });
          await fetch(`https://api.trello.com/1/cards/${prior.id}/actions/comments?${cq}`, { method: "POST" }).catch(() => null);
        } else await problem(`club-signup: Trello update ${r.status} ${(await r.text()).slice(0, 300)}`);
      }
      if (!rec.trello_card_id) {
        const q = new URLSearchParams({ key: tk, token: tt, idList: TRELLO_ACTIVE_LIST, pos: "top", name, desc });
        const r = await fetch(`https://api.trello.com/1/cards?${q}`, { method: "POST" });
        if (r.ok) rec.trello_card_id = (await r.json()).id;
        else await problem(`club-signup: Trello ${r.status} ${(await r.text()).slice(0, 300)}`);
      }
    } catch (e) { await problem("club-signup: Trello failed", e); }
  }
  await putClub(ctx, rec);

  await alertMike(ctx, `New club affiliate${held ? ` (on hold, ${v.state})` : ""}: ${v.club_name} (${code})`, desc.replace(/\*\*/g, ""), v.email);

  // Signed up from the pickle.tours/clubs landing page: send them back to that site's thank-you page.
  if (fromPickle) return redirect(`${PICKLE_THANKS}?code=${encodeURIComponent(code)}&plan=${plan}${held ? "&held=1" : ""}`);
  return html(registeredPage(v.club_name, v.email, held ? STATES[v.state] : undefined));
}

async function alertMike(ctx: Context, subject: string, text: string, replyTo: string) {
  const rk = Netlify.env.get("RESEND_API_KEY");
  if (!rk || !isProduction(ctx)) return;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Pickle Dot Tours <noreply@pickle.tours>", to: [Netlify.env.get("CLUB_ALERT_TO") || "mike@pickle.tours"],
        ...(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo) ? { reply_to: replyTo } : {}), subject, text,
      }),
    });
    if (!r.ok) await problem(`club-signup: Resend ${r.status} ${(await r.text()).slice(0, 300)}`);
  } catch (e) { await problem("club-signup: Resend failed", e); }
}

export default async (req: Request, ctx: Context) => {
  const url = new URL(req.url);
  if (url.pathname === "/api/club-signup") return req.method === "POST" ? submit(req, ctx) : html(notFound(), 405);
  // Clubs register at pickle.tours/clubs (Mike, 2 Dec 2026: the separate /clubs/register form is retired). Old links forward there.
  if (url.pathname === "/clubs/register" && isProduction(ctx)) return new Response(null, { status: 301, headers: { Location: `${PICKLE}/clubs${url.search}` } });
  const email = (url.searchParams.get("email") ?? "").trim().slice(0, 200);
  const short = normCodePrefix(url.searchParams.get("short") ?? "").slice(0, 14);
  return html(registerPage(blank(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "", short), registrationOpen(ctx)), 200,
    { "X-Robots-Tag": "noindex, nofollow" });
};

export const config: Config = { path: ["/clubs/register", "/api/clubs/register-form", "/api/club-signup"] };
