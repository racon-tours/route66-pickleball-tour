/**
 * Coaches program (Mike, 23 Dec 2026, Trello "Coaches program"). A coach brings their own group on ONE departure.
 *   - from the first seat, everyone in the group saves $500 per person with the coach's code and the coach earns $500
 *     per person who travels ("c", both; "starts immediately")
 *   - 6 seats, the coach's own included: their own court for half of each regular club session
 *   - 12: a second court, and the coach's own seat is free        - 18: a third court
 *   - 24: a fourth court, a second free seat, and they are a featured coach: they teach the small group clinics their
 *     way for half of each session, and every passenger on the departure gets their packet
 *   - the coach's page and "join me" kit are co-branded right away; the contract is e-signed before any free seat
 * The team works each coach on work.pickle.tours (Coaches), through /api/work/coaches (lib/coach-work.mts).
 * Claude's choices until Mike says otherwise: no fee on the coach's own seat or on free seats; the code and the public
 * page switch on when the team presses Approve; Florida coaches wait; four coach courts per departure in all.
 *
 * CLOSED in production until Netlify has COACHES_OPEN=on. Test copies are always open, send no real email, make no
 * WeTravel code and keep their own records.
 *
 * Storage: Netlify Blobs "coaches" (production) or "coaches-preview".
 *   coach/<token>   JSON Coach      slug/<slug>  token      code/<CODE>  token      mail/<sha256(email)>  token
 *   photo/<token>   the coach's photo (JPEG made in their browser)
 */
import { getStore } from "@netlify/blobs";
import { base, isProduction, isLive, sha256Hex, depShort, depStart, isWest } from "./rally.mts";

export const OFF_PP = 500;      // dollars per person the group saves
export const FEE_PP = 500;      // dollars per person the coach earns
export const COURTS_MAX = 4;    // coach courts per departure, all coaches together
export const TERMS_VERSION = "2026-12-23-draft";
export const TERMS_URL = "https://pickle.tours/coach-terms";

export interface Tier { at: number; short: string; coach: string; guest: string }
export const TIERS: Tier[] = [
  { at: 6, short: "Your own court", coach: "Your own court for half of each regular club session", guest: "has a court of their own to coach on for half of each regular club session" },
  { at: 12, short: "Your seat is free", coach: "Your seat is free, and you get a second court", guest: "has two courts for half of each regular club session" },
  { at: 18, short: "A third court", coach: "A third court", guest: "has three courts for half of each regular club session" },
  { at: 24, short: "Featured coach", coach: "A fourth court, a second free seat, and you're the featured coach on the departure", guest: "is the featured coach on this departure" },
];

export interface Coach {
  token: string; slug: string; name: string; first: string; email: string; phone: string; state: string;
  teaches: string; cert: string; dupr?: string; expected?: string; headline?: string; bio: string; dep: string; code: string;
  photo?: boolean;
  /** Seats booked with the code, the coach's own included; counted by the club-kit Worker. */
  seats: number;
  seats_at?: string;
  orders?: { id: string; guests: number; coach?: boolean }[];
  terms: { version: string; at: string; ip: string; ua: string };
  contract?: { version: string; name: string; at: string; ip: string; ua: string };
  approved_at?: string;
  approved_by?: string;
  /** What the team ticked when approving: the certification checked, and proof of insurance seen. */
  checked?: { cert: boolean; insurance: boolean };
  code_live_at?: string;
  /** Switched off by the team: the page is closed and the code is out of WeTravel. Bookings already made still count. */
  off_at?: string;
  told_tier?: number;
  /** Free seats the team has taken off bookings in WeTravel, by hand. */
  seats_applied?: number;
  /** The featured-coach packet: when the team first sent it, and to whom (sha256 of the email -> when). After that, anyone
   *  who books the departure later gets it from the daily run. */
  packet?: { on_at: string; sent: Record<string, string>; no_email?: number };
  /** Balance date: the count is final. */
  settled?: { at: string; seats: number; fee_seats: number };
  created_at: string; updated_at: string;
}

let testStore: any = null;
/** Tests only. */
export function _setStore(s: any) { testStore = s; }
export const coachStore = (ctx: any) =>
  testStore ?? getStore({ name: isProduction(ctx) ? "coaches" : "coaches-preview", consistency: "strong" });

export const coachesOpen = (ctx: any) =>
  !isProduction(ctx) || (Netlify.env.get("COACHES_OPEN") || "").trim().toLowerCase() === "on";

export async function getCoach(ctx: any, token: string): Promise<Coach | null> {
  return /^[a-f0-9]{40}$/.test(token) ? ((await coachStore(ctx).get(`coach/${token}`, { type: "json" })) as Coach | null) : null;
}
async function via(ctx: any, key: string) {
  const t = await coachStore(ctx).get(key);
  return t ? getCoach(ctx, String(t)) : null;
}
export const coachBySlug = (ctx: any, slug: string) => (/^[a-z0-9-]{3,60}$/.test(slug) ? via(ctx, `slug/${slug}`) : Promise.resolve(null));
export const coachByCode = (ctx: any, code: string) => (/^[A-Z0-9]{6,20}$/.test(code) ? via(ctx, `code/${code}`) : Promise.resolve(null));
export const coachByMail = async (ctx: any, email: string) => via(ctx, `mail/${await sha256Hex(email.trim().toLowerCase())}`);

export async function putCoach(ctx: any, c: Coach) {
  c.updated_at = new Date().toISOString();
  await coachStore(ctx).setJSON(`coach/${c.token}`, c);
}
export async function addCoach(ctx: any, c: Coach) {
  const s = coachStore(ctx);
  await putCoach(ctx, c);
  await s.set(`slug/${c.slug}`, c.token);
  await s.set(`code/${c.code}`, c.token);
  await s.set(`mail/${await sha256Hex(c.email)}`, c.token);
}

export const tierOf = (seats: number) => [...TIERS].reverse().find((t) => seats >= t.at) ?? null;
export const nextTier = (seats: number) => TIERS.find((t) => seats < t.at) ?? null;
export const courtsOf = (seats: number) => TIERS.filter((t) => seats >= t.at).length;
export const freeSeats = (seats: number) => (seats >= 24 ? 2 : seats >= 12 ? 1 : 0);
export const isFeatured = (c: Coach) => c.seats >= 24;
/** The public page and code are on. */
export const isOn = (c: Coach) => !!c.approved_at && !c.off_at;
export async function listCoaches(ctx: any): Promise<Coach[]> {
  const { blobs } = await coachStore(ctx).list({ prefix: "coach/" });
  const out: Coach[] = [];
  for (const b of blobs) { const c = (await coachStore(ctx).get(b.key, { type: "json" })) as Coach | null; if (c) out.push(c); }
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
}
/** Removes a sign-up that was never approved: record, page address, code, email and photo. */
export async function forgetCoach(ctx: any, c: Coach) {
  const s = coachStore(ctx);
  for (const k of [`photo/${c.token}`, `slug/${c.slug}`, `code/${c.code}`, `mail/${await sha256Hex(c.email)}`, `coach/${c.token}`]) await s.delete(k);
}
/** Seats that earn the fee: everyone but the coach, less the second free seat. Before the coach has booked, all of them. */
export function feeSeats(c: Coach): number {
  const own = (c.orders ?? []).some((o) => o.coach) ? 1 : 0;
  return Math.max(0, c.seats - own - Math.max(0, freeSeats(c.seats) - 1));
}
/** Free seats can be applied only once the contract is signed. */
export const freeSeatsReady = (c: Coach) => (c.contract ? freeSeats(c.seats) : 0);

export const coachUrl = (c: Coach) => `${base()}/coach/${c.slug}`;
export const coachKitUrl = (c: Coach) => `${coachUrl(c)}/kit?k=${c.token}`;
export const packetUrl = (c: Coach) => `${coachUrl(c)}/packet`;
export const coachSignUrl = (c: Coach) => `${coachUrl(c)}/agreement?k=${c.token}`;
export const possessive = (n: string) => (/s$/i.test(n) ? `${n}'` : `${n}'s`);

/** The partnership line, on the page and every printed piece. */
export const partnerLine = (c: Coach) =>
  `Produced in partnership with ${c.name}. The Route 66 Pickleball Tour is sold and operated by Pickle Dot Tours. ${c.name} is an independent coach who earns a fee, and may receive free travel, when you book.`;

/** "Coach Dana Whitfield", without doubling the word for someone who signs up as "Coach Dana". */
export const coachName = (c: Coach) => `Coach ${c.name.replace(/^coach\s+/i, "")}`;
/** Where and when the group meets, for the promo line: "Chicago" or "LA", and the departure's first day. */
export const meets = (c: Coach) => ({ city: isWest(c.dep) ? "Chicago" : "LA", day: depStart(c.dep) });
/** The line on every promo piece, in Mike's words (24 Dec 2026). "Our group price", never a dollar amount. */
export const promoLine = (c: Coach) =>
  `Join ${coachName(c)} in ${meets(c).city} on ${meets(c).day}, 2027 for an 11-day pickleball adventure. Book with code ${c.code} for our group price.`;

export const texts = (c: Coach) => {
  const u = coachUrl(c), { city, day } = meets(c);
  return {
    post: `${promoLine(c)} #ad I earn a fee when you book with my code. ${u}`,
    text: `${promoLine(c)} I earn a fee when you book with it. Details: ${u}`,
    subject: `Join ${coachName(c)} in ${city} on ${day}`,
    email: `Hi,\n\nJoin me in ${city} on ${day}, 2027 for an 11-day pickleball adventure: the Route 66 Pickleball Tour. We travel by motorcoach between Chicago and Santa Monica, with grand hotels, two resort stays, three tournaments, and breakfast and lunch every day.\n\nBook with code ${c.code} for our group price. The bigger our group gets, the more court time I have with you along the way.\n\nEverything is on my page: ${u}\n\nI earn a fee when you book with my code. Pickle Dot Tours runs the tour and handles every booking.\n\n${c.first}`,
  };
};
/** True on the live site; test copies make no code in WeTravel. */
export const liveCodes = () => isLive();
