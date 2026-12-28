/**
 * Club affiliate program — shared data + rendering helpers.
 *
 * Storage: Netlify Blobs. Production uses store "clubs"; every other deploy
 * context (deploy previews, branch deploys, netlify dev) uses "clubs-preview",
 * so testing never touches real club records.
 *
 * Keys:
 *   club/<token>   JSON ClubRecord (one per prospect; token is unguessable)
 *   slug/<slug>    token that owns the URL slug   (written on registration)
 *   code/<CODE>    token that owns the promo code (written on registration)
 */
import { getStore } from "@netlify/blobs";

export const TERMS_VERSION = "2026-11-30"; // must match the version line on pickle.tours/club-terms (pickle-tours repo, club-terms.html)
export const TERMS_URL = "https://pickle.tours/club-terms";
/** Club-facing pages live on pickle.tours (Mike, 30 Nov 2026). pickle.tours proxies /clubs/register, /join/* and the club APIs here. */
export const PICKLE = "https://pickle.tours";
/** The visitor's IP. Pages proxied through pickle.tours reach us with the visitor first in X-Forwarded-For. */
export function clientIp(req: Request): string | undefined {
  const first = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  return first || req.headers.get("x-nf-client-connection-ip") || undefined;
}
export const CODE_SUFFIX = "500"; // e.g. ABQE500. Was "MEMBER500" (Nov 2026) and "FAM" before that — never use FAM: travel advisors read it as "familiarization trip"
const LEGACY_SUFFIXES = ["MEMBER500", "FAM"]; // checked before CODE_SUFFIX so MPCMEMBER500 -> MPC

/**
 * Two club plans (Mike, 18 Dec 2026). The plan is chosen on the sign-up form and shows in the code's last digits.
 *   referral: members save $500 per person (<SHORT>500) and the club earns a $500 referral fee per booking.
 *   benefit:  members save $750 per person (<SHORT>750); no referral fee, nothing to disclose.
 * Clubs in BENEFIT_ONLY_STATES (FL) can only choose the benefit plan.
 */
export type Plan = "referral" | "benefit";
export const PLANS: Record<Plan, { suffix: string; amount: number; label: string }> = {
  referral: { suffix: "500", amount: 500, label: "$500 off per person for members, $500 referral fee per booking for the club" },
  benefit: { suffix: "750", amount: 750, label: "$750 off per person for members, no referral fee" },
};
export const planOf = (code: string): Plan => (/750$/.test(String(code).toUpperCase()) ? "benefit" : "referral");
export const SITE = "https://route66pickleballtour.com";

export const RESERVED = new Set([
  "api", "assets", "join", "club-preview", "club-terms", "thanks", "index", "robots", "sitemap",
  "dates", "terms", "privacy", "brochure", "admin", "clubs", "club", "about", "contact", "faq",
  "book", "booking", "waitlist", "route66", "pickle", "pickletours", "tour", "tours", "netlify", "register",
  "rally", "rally-admin", "rally-outbox", "groups", "itinerary", "info-session", "cities", "gift", "pickleball-vacations",
]);

export type Status = "prospect" | "active" | "held" | "declined"; // held = registered but waiting on a state registration (FL)

export interface ClubRecord {
  token: string;
  club_name: string;
  city?: string;
  state?: string;
  contact_name?: string;
  contact_email?: string;
  website?: string;
  logo_url?: string;
  member_note?: string;        // e.g. "1,200 members, 24 courts"
  address_1?: string;          // self-signup: club street address (for the Tour Amigo partner record)
  zip?: string;
  phone?: string;
  contact_title?: string;
  suggested_slug: string;
  suggested_code: string;      // full code incl. suffix, e.g. MPC500
  status: Status;
  trello_card_id?: string;
  meta?: Record<string, string>; // pipeline bookkeeping (drafted_at, subject, card_id, activated_at…)
  created_at: string;
  updated_at: string;
  registration?: {
    slug: string;
    code: string;
    terms_version: string;
    signer_name: string;
    signer_title: string;
    signer_email: string;
    agreed_at: string;
    agreed_ip?: string;
    mailerlite_optin: boolean;
    plan?: Plan;                 // missing on clubs registered before 18 Dec 2026 = referral
    mailerlite_ok?: boolean;
  };
}

/** US states + DC for the sign-up form. */
export const STATES: Record<string, string> = {
  AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",DE:"Delaware",
  DC:"District of Columbia",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",
  KS:"Kansas",KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",
  MS:"Mississippi",MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",
  NM:"New Mexico",NY:"New York",NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",
  PA:"Pennsylvania",RI:"Rhode Island",SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",
  VT:"Vermont",VA:"Virginia",WA:"Washington",WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming",
};

const stateSet = (env: string, dflt: string) => new Set(
  ((globalThis as any).Netlify?.env.get(env) ?? dflt).split(",").map((x: string) => x.trim().toUpperCase()).filter(Boolean),
);

/** Clubs in these states can't register; Mike gets an email to follow up by hand (HI). Env: CLUB_BLOCKED_STATES. */
export const BLOCKED_STATES = stateSet("CLUB_BLOCKED_STATES", "HI");

/**
 * Clubs in these states register normally but stay on hold (link off, no code, no kit) until the state's
 * seller-of-travel registration clears. None right now (FL cleared 19 Nov 2026, ST150318). Env: CLUB_HELD_STATES.
 * Release with clubs.py release.
 */
export const HELD_STATES = stateSet("CLUB_HELD_STATES", "");

/** Clubs in these states can only choose the $750 member-benefit plan, with no referral fee (Mike, 18 Dec 2026: FL). Env: CLUB_BENEFIT_ONLY_STATES. */
export const BENEFIT_ONLY_STATES = stateSet("CLUB_BENEFIT_ONLY_STATES", "FL");

export function isProduction(ctx: any): boolean {
  return ctx?.deploy?.context === "production";
}

export function store(ctx: any) {
  return getStore({ name: isProduction(ctx) ? "clubs" : "clubs-preview", consistency: "strong" });
}

export async function getClub(ctx: any, token: string): Promise<ClubRecord | null> {
  if (!/^[a-z0-9]{16,64}$/.test(token)) return null;
  return (await store(ctx).get(`club/${token}`, { type: "json" })) as ClubRecord | null;
}

export async function putClub(ctx: any, rec: ClubRecord) {
  rec.updated_at = new Date().toISOString();
  await store(ctx).setJSON(`club/${rec.token}`, rec);
}

export async function listClubs(ctx: any): Promise<ClubRecord[]> {
  const s = store(ctx);
  const { blobs } = await s.list({ prefix: "club/" });
  const out: ClubRecord[] = [];
  for (const b of blobs) {
    const r = (await s.get(b.key, { type: "json" })) as ClubRecord | null;
    if (r) out.push(r);
  }
  return out;
}

/** Take a club out: its link stops working and its address and code are free again. Codes in WeTravel are separate and are not touched. */
export async function declineClub(ctx: any, token: string): Promise<ClubRecord | null> {
  const rec = await getClub(ctx, token); // read again here, so a sign-up step that just saved isn't overwritten
  if (!rec) return null;
  if (rec.registration) {
    const s = store(ctx);
    for (const k of [`slug/${rec.registration.slug}`, `code/${rec.registration.code}`]) {
      const owner = await s.get(k);
      if (owner === token) await s.delete(k); // never take away a name another club has since registered
    }
  }
  rec.status = "declined";
  await putClub(ctx, rec);
  return rec;
}

export async function clubBySlug(ctx: any, slug: string): Promise<ClubRecord | null> {
  const token = await store(ctx).get(`slug/${slug}`);
  if (!token) return null;
  const rec = await getClub(ctx, token);
  return rec && rec.status === "active" ? rec : null;
}

/**
 * Clubs have no web page of their own (dropped 3 Nov 2026). route66pickleballtour.com/<slug> is a short
 * link that forwards to the tour home page with GA tags, so visits, waitlist signups and bookings can be
 * traced to the club in Google Analytics. The code itself does the discount; the link only does tracking.
 */
export function trackingUrl(slug: string, code: string): string {
  const q = new URLSearchParams({
    utm_source: slug, utm_medium: "club", utm_campaign: "club-referral", utm_content: code,
  });
  return `/?${q}`;
}

/**
 * Clubs set up by hand (partner + code made directly in Tour Amigo) rather than through /join.
 * Same behavior as a signed-up club's link. slug -> members' code.
 */
export const MANUAL_LINKS: Record<string, string> = {
  abqe: "ABQE500", // Picklr Albuquerque East (Jeaney) — set up 3 Nov 2026
};

export function normSlug(v: string): string {
  return v.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

export function slugProblem(slug: string): string | null {
  if (slug.length < 3 || slug.length > 40) return "Use 3–40 letters, numbers or dashes.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return "Use letters, numbers and single dashes only.";
  if (RESERVED.has(slug)) return "That address is reserved. Try another.";
  return null;
}

export function normCodePrefix(v: string): string {
  let p = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
  for (const sfx of [...LEGACY_SUFFIXES, CODE_SUFFIX, "750"]) {
    if (p.endsWith(sfx) && p.length > sfx.length) { p = p.slice(0, -sfx.length); break; }
  }
  return p;
}

export function codeProblem(prefix: string): string | null {
  if (prefix.length < 3 || prefix.length > 6) return `Use 3–6 letters or numbers before ${CODE_SUFFIX}.`;
  return null;
}

/** Is slug/code free for this token? (A club re-submitting its own choices is fine.) */
export async function isFree(ctx: any, kind: "slug" | "code", value: string, token?: string) {
  const owner = await store(ctx).get(`${kind}/${value}`);
  return !owner || owner === token;
}

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export function discountText(): string {
  return Netlify.env.get("CLUB_DISCOUNT_TEXT") || "$500 per person";
}

export function html(body: string, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders },
  });
}

export async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
