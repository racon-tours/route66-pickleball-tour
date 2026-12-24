/**
 * Group rally program. Two kinds of rally run side by side, chosen by when the organizer accepted the Group Organizer
 * Terms (isRateRally below). Every rally travels together on ONE departure, and every rally's group code works on that
 * departure only.
 *
 * 12-guest rallies (started before RATE_TERMS_FROM; Mike, 13 Dec 2026). An organizer fills in the form on /groups and
 * gets a rally page right away; friends tick every 2027 departure they could make. When 12 guests pick the same
 * departure the group is on: the club-kit Worker sets up the rally's code (made on the Group Organizers sheet when the
 * rally started) in the booking system and sends it back here, and everyone who picked that departure gets the code by
 * email with 3 business days to book (Mike, 17 Dec 2026; it was 10 calendar days). At 12 deposits (entered by hand in
 * /rally-admin) the group is confirmed and the organizer earns a free seat (a second at 24). The daily seat check
 * (rally-seats.mts) gives a short rally its $500 code anyway.
 *
 * Rate rallies (started on or after RATE_TERMS_FROM; Mike, 17-18 Dec 2026). No minimum, no booking window, no free
 * seats, no clawback, no seat check. The group discount is RATE_STEP per person for creating the rally plus RATE_STEP
 * per person for each guest who books, up to RATE_CAP (groupRate; Mike, 18 Dec 2026: "we only
 * increment the discount with bookings", "up to 1k pp"). Bookings are counted by hand in /rally-admin. The rally's one
 * departure is the organizer's date when they picked only one, otherwise the first date anyone asks to book ("Book this
 * date" on the rally page, handled by /api/rally/join with a `book` field). From then on everyone on that date gets a
 * code of their own (Mike, 18 Dec 2026: "a code unique to the user - so we can issue a new code with a higher discount
 * to the next person to join the rally"): one use (two for a couple), on that departure's WeTravel trip only, worth the
 * group discount at the moment it is made. The club-kit Worker makes it when RALLY_RATE_CODES=on; otherwise the team
 * makes it in WeTravel and sends it from /rally-admin. On the balance date, 75 days before departure, the count is
 * final, and everyone gets the group's final discount before their balance is due: the team takes the difference
 * between each person's code and the final discount off their booking by hand (Mike, 18 Dec 2026: "they will receive
 * the group's final discount before the balance is due"); /rally-admin lists it. A rally with no bookings can be
 * released from /rally-admin so it can pick again.
 *
 * Storage: Netlify Blobs. Production uses store "rally"; every other deploy context uses "rally-preview", so
 * testing never touches real records. Group codes live only here (never in git: this repo is public).
 *
 * Keys:
 *   org/<token>                JSON Organizer (token is unguessable; it also opens the organizer's own page)
 *   slug/<slug>                organizer token that owns /rally/<slug>
 *   orgmail/<sha256(email)>    organizer token for that email (one rally page per email)
 *   join/<token>/<sha(email)>  JSON Join (one per friend per rally)
 *   admin-link/<sha(t)>        JSON {email, exp}   one-time sign-in link for /rally-admin (15 minutes)
 *   admin-sess/<sha(s)>        JSON {email, exp}   signed-in session for /rally-admin (7 days)
 */
import { getStore } from "@netlify/blobs";
import { DEPARTURES, type Departure } from "./site-shell.mts";
import { problem } from "./problem.mts";

export const SITE = "https://route66pickleballtour.com";
export const GROUP_MIN = 12;          // guests on one departure for a group to be on, and deposits to confirm it
export const BOOK_BUSINESS_DAYS = 3;
/** Organizers who accepted the Group Organizer Terms before the 17 Dec 2026 version keep the old 10 calendar days
 *  (terms 11.1 and 3.3, Mike approved the change 17 Dec 2026). */
export const OLD_TERMS_BEFORE = "2026-12-17T18:00:00.000Z";
export const OLD_BOOK_DAYS = 10;  // business days to book once the code goes out (Mike, 17 Dec 2026: was 10 calendar days)
/** US federal holidays (observed dates) that don't count as business days for the booking window. */
export const HOLIDAYS = new Set([
  "2026-12-25", "2027-01-01", "2027-01-18", "2027-02-15", "2027-05-31", "2027-06-18", "2027-07-05",
  "2027-09-06", "2027-10-11", "2027-11-11", "2027-11-25", "2027-12-24", "2027-12-31",
]);
export const SECOND_SEAT_AT = 24;     // deposits for the organizer's second free seat
export const SEATS_PER_DEPARTURE = 2; // free organizer seats on each departure, first groups to 12 deposits
export const TZ = "America/Chicago";

/** Rate rallies (Mike, 17 Dec 2026): an organizer who accepted the terms at or after this moment gets the growing group
 *  discount instead of the 12-guest program. 11 pm Central, 17 Dec 2026, when Group Organizer Terms version
 *  2026-12-18 takes effect; rallies started before it keep the 12-guest program they accepted. */
export const RATE_TERMS_FROM = "2026-12-18T05:00:00.000Z";
export const RATE_STEP = 100;   // dollars per person: one step for creating the rally, one per guest who books (Mike, 18 Dec 2026: no deposit rule, they book when ready)
export const RATE_CAP = 1000;   // dollars per person, reached at 9 paid guests
export const BALANCE_DAYS = 75; // balances are due this many days before departure; the rate is counted then
export const isRateRally = (o: Organizer) => (o.terms_accepted_at ?? o.created_at) >= RATE_TERMS_FROM;
/** One public code per rally (Mike, 18 Dec 2026: "giving someone's rally a unique code that they can promote publicly
 *  and we simply adjust its value every time someone books"; "i'm OK with the organizers posting it publicly  we need
 *  the promotion"). A code rally is a rate rally (same $100 steps to $1,000, same balance-date top-up) with no sign-ups
 *  and no personal codes: the rally page shows the code, the discount it gives now and a Book button for the rally's
 *  one departure. New rallies are code rallies only once ONE_CODE_RALLIES is true (at go-live, with Mike's yes to the
 *  reworded Group Organizer Terms). */
export const ONE_CODE_RALLIES = true; // live 18 Dec 2026, 12:15 pm CT (Mike: "yes")
export const isCodeRally = (o: Organizer) => o.kind === "code";
/** New rallies are code rallies in production once ONE_CODE_RALLIES is true, and always on previews, for testing. */
export const codeRalliesOn = (ctx: any) => ONE_CODE_RALLIES || !isProduction(ctx);
/** The rally's public code: the page address's letters in capitals, "ching-abcd" -> "CHINGABCD". Letters and digits
 *  only, 6 to 20, so WeTravel takes it. */
export function rallyCodeName(o: Organizer): string {
  let c = o.slug.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 20);
  while (c.length < 6) c += "R";
  return c;
}
/** Group discount per person for a rate rally with `count` paid guests on the code. */
export const groupRate = (count: number) => Math.min(RATE_CAP, RATE_STEP * (1 + Math.max(0, Math.floor(count || 0))));
/** A rate rally's discount now: the rate stored when the team marked the balance-date steps done, else from the count. */
export function currentRate(o: Organizer): number {
  const held = rallyDeparture(o);
  const g = held ? o.groups[held] : undefined;
  return g?.final_rate ?? groupRate(g?.deposits ?? 0);
}
/** What the whole group is saving in all (Mike, 17 Dec 2026): the organizer plus each paid guest counted, times the
 *  per-person discount. $100 when the rally starts, $900 at two paid guests, $2,500 at four. */
export const groupSavings = (count: number, rate = groupRate(count)) => rate * (1 + Math.max(0, Math.floor(count || 0)));
export const currentSavings = (o: Organizer) => groupSavings(rateCount(o), currentRate(o));
/** Guests who booked a rate rally's departure, the organizer not counted (they earned the first
 *  step by starting the rally). Entered by hand in /rally-admin; a couple who book counts as two. */
export function rateCount(o: Organizer): number {
  const held = rallyDeparture(o);
  return held ? o.groups[held]?.deposits ?? 0 : 0;
}
/** "2027-01-28": the balance date, BALANCE_DAYS before the departure's first day. */
export function balanceDateIso(dep: string): string {
  const s = depStartIso(dep);
  if (!s) return "";
  return new Date(Date.parse(`${s}T12:00:00Z`) - BALANCE_DAYS * 86400000).toISOString().slice(0, 10);
}
/** "Thursday, January 28" for the balance date (noon UTC keeps it on the same day in Central time). */
export const balanceDateText = (dep: string) => (balanceDateIso(dep) ? niceDate(`${balanceDateIso(dep)}T12:00:00Z`) : "");
/** True once the balance date is over in Central time: the count is final. */
/** True from the balance date itself: the day the team settles each rally booking's final discount, before balances
 *  are taken (Mike, 18 Dec 2026: "they will receive the group's final discount before the balance is due"). */
export function balanceReached(dep: string): boolean {
  const b = balanceDateIso(dep);
  if (!b) return false;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return today >= b;
}

export function pastBalance(dep: string): boolean {
  const b = balanceDateIso(dep);
  if (!b) return false;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return today > b;
}

/** Group codes: letters and digits only, 6 to 20 of them, kept in capitals. Catches typos like "abc" before
 *  anything is emailed. Tour Amigo's own codes are 8 characters; WeTravel discount codes can be longer. */
export const normCode = (c: string) => c.trim().toUpperCase();
export const validCode = (c: string) => /^[A-Z0-9]{6,20}$/.test(c);

/** Free organizer seats a group has earned: one at GROUP_MIN deposits, two at SECOND_SEAT_AT. */
export const seatsEarned = (deposits: number) => (deposits >= SECOND_SEAT_AT ? 2 : deposits >= GROUP_MIN ? 1 : 0);

/** True while a departure's group code is out and its booking window hasn't closed (on or confirmed). Rate
 *  rallies (personCodes) have no group code: each guest gets their own, so only the date and window count. */
export function bookingOpen(g: GroupState, personCodes = false): boolean {
  return (g.status === "on" || g.status === "confirmed") && (personCodes || !!g.code) && !!g.book_by && Date.parse(g.book_by) > Date.now();
}

/** "12 of 12" up to the goal, then "14 (reached 12)". */
export const countText = (n: number) => (n >= GROUP_MIN ? `${n} (reached ${GROUP_MIN})` : `${n} of ${GROUP_MIN}`);

/** Where a guest books one departure. Switched to WeTravel on 15 Dec 2026 (Mike); WeTravel is now the default and
 *  BOOKING_PLATFORM=touramigo is no longer used. Netlify holds BOOKING_PLATFORM=wetravel and WETRAVEL_URLS. WeTravel sells one trip per departure (Mike, 15 Dec 2026), so
 *  WETRAVEL_URLS is a JSON object of departure number to that trip's booking link, e.g.
 *  {"R662701":"https://book.pickle.tours/trips/...","R662702":"..."}. It lives in Netlify, not in this public repo,
 *  because the trips are private until go-live. A departure missing from it falls back to the booking section. */
export const bookingPlatform = () => (Netlify.env.get("BOOKING_PLATFORM") || "wetravel").toLowerCase();
let wtUrls: Record<string, string> | null = null;
export function wetravelUrl(dep: string): string {
  if (!wtUrls) {
    try { wtUrls = JSON.parse(Netlify.env.get("WETRAVEL_URLS") || "{}"); } catch { wtUrls = {}; }
  }
  return String(wtUrls?.[dep] ?? "").trim();
}
export const TA_REF: Record<string, string> = { W: "01a1a22fc9167e9237109dec83fd5c8e", E: "01a1a2255b5315987c0321a5550db202" };

export type GroupStatus = "forming" | "waiting_code" | "on" | "confirmed" | "closed";

export interface GroupState {
  status: GroupStatus;
  reached_at?: string;   // when it first reached GROUP_MIN
  code?: string;         // the Tour Amigo group code (private)
  on_at?: string;        // when the code went out
  book_by?: string;      // ISO, end of day 10 in Central time
  deposits?: number;     // entered by hand from Tour Amigo
  seats_awarded?: number;
  confirmed_at?: string;
  closed_at?: string;
  guests_told_confirmed?: number; // how many guests were emailed that the group is confirmed
  /** Set by the daily seat check (Mike, 17 Dec 2026): fewer than 13 seats were left on this departure before the rally
   *  reached 12, so the rally gets its $500 code anyway, first come first served on the seats left. Its emails use the
   *  "didn't reach 12" wording, and it books until the departure, not for 3 business days. */
  short?: boolean;
  short_seats?: number;  // seats WeTravel showed left when the check ran
  // Rate rallies only (see the top of this file):
  locked_by?: string;    // email of whoever pressed "Book this date" (the organizer's or a sign-up's)
  final_rate?: number;   // per person, set when the team marks the balance-date steps done
  trued_up_at?: string;  // when the team marked the balance-date steps done in WeTravel
  // Code rallies, counted by the club-kit Worker from WeTravel (Mike, 18 Dec 2026: "yes" to the Worker counting each
  // rally's bookings and raising its code with nobody involved). See /api/rally/booked.
  auto_count?: number;   // guests the Worker last counted on the code, the organizer not counted
  auto_at?: string;      // when it last counted
  auto_orders?: { id: string; guests: number; organizer?: boolean }[]; // WeTravel orders made with the code
}

/** A rate rally's code for one person (or a couple booking together), made on the rally's one departure. */
export interface PersonCode {
  code: string;
  dep: string;
  amount: number;     // dollars per person off at checkout: the group discount when it was made
  uses: number;       // WeTravel use limit: 1, or 2 for a couple
  asked_at: string;   // when it was made up here
  made_at?: string;   // when it was live in WeTravel (the Worker said so, or the team pressed Codes made)
  sent_at?: string;   // when it was emailed
}

/** The launch offer (code ZEROZERO2, $250 off per person through 31 Dec 2026). A rally code and the launch code can't
 *  be used together at checkout (Mike, 18 Dec 2026: "they cant use the code and the launch discount together"). Someone
 *  who booked with the launch code before starting or joining a rally keeps it and also gets the group discount (Mike,
 *  18 Dec 2026: "they can have both"), the two together up to RATE_CAP ("max 1000 pp"). */
export const LAUNCH_OFF = 250;
export const LAUNCH_ENDS = "2027-01-01T06:00:00.000Z"; // midnight Central at the end of 31 Dec 2026
export const launchOn = (at = Date.now()) => at < Date.parse(LAUNCH_ENDS);

export interface Organizer {
  token: string;
  slug: string;
  name: string;
  first: string;
  email: string;
  phone: string;
  message: string;
  message_hidden?: boolean;
  departure_pref?: string;   // rallies started before 15 Dec 2026: one hoped-for date
  /** The dates the organizer picked when starting the rally (Mike, 15 Dec 2026: "the rally organizer also needs to
   *  be able to pick more than one date if they only get one shot at it"). Friends choose among these; empty = all. */
  departure_prefs?: string[];
  booked?: string;
  size?: string;
  ip?: string;
  /** When they ticked the box accepting the Group Organizer Program Terms (accepting online counts as their signature). */
  terms_accepted_at?: string;
  groups: Record<string, GroupState>;
  my_code?: PersonCode;  // rate rallies: the organizer's own code
  /** "code": one public code for the whole rally (isCodeRally). Unset for older rallies. */
  kind?: "code";
  /** Code rallies: the rally's one code on its departure's WeTravel trip, no use cap. `amount` is what WeTravel takes off
   *  per person now; `made_at` is set once it's live. `wanted` is an amount waiting to be put in WeTravel by hand
   *  (automatic codes off, or the Worker couldn't do it), and `asked_at` when the team was emailed about it. */
  rally_code?: { code: string; amount: number; made_at?: string; wanted?: number; asked_at?: string };
  created_at: string;
  updated_at: string;
}

export interface Join {
  org: string;
  name: string;
  first: string;
  email: string;
  party: 1 | 2;
  /** Coming on their own and open to seeing possible roommate matches. Only set when party is 1. */
  roommate?: boolean;
  departures: string[];
  /** When they ticked the required box agreeing to emails about the group and to the organizer seeing their first name and dates. */
  optin_at?: string;
  via?: string;
  code_sent?: Record<string, string>; // departure -> when its code email went out
  my_code?: PersonCode;  // rate rallies: this sign-up's own code
  created_at: string;
  updated_at: string;
}

// ---------- storage ----------

let testStore: any = null;
/** Tests only: swap in an in-memory store. */
export function _setStore(s: any) { testStore = s; }

export const isProduction = (ctx: any) => ctx?.deploy?.context === "production";
/** Roommate matching stays off on the live site until the Booking Terms carry the roommate sections
 *  (5.2 and 15.3A). Turn it on there by setting ROOMMATE_MATCHING=on. Test copies always show it. */
export const roommateOn = (ctx: any) => !isProduction(ctx) || Netlify.env.get("ROOMMATE_MATCHING") === "on";

export function store(ctx: any) {
  if (testStore) return testStore;
  return getStore({ name: isProduction(ctx) ? "rally" : "rally-preview", consistency: "strong" });
}

export async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomToken(bytes = 20): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const SLUG_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
export function slugSuffix(n = 4): string {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return [...a].map((b) => SLUG_CHARS[b % SLUG_CHARS.length]).join("");
}

/** A new personal code name: up to 10 letters and digits of the rally's address, then 5 random ones (6 to 15 in all,
 *  so it passes validCode). Random enough that a code can't be guessed from another guest's. */
export function personCodeName(o: Organizer): string {
  const head = (o.slug.replace(/[^a-z0-9]/gi, "").toUpperCase() || "RALLY").slice(0, 10);
  return head + slugSuffix(5).toUpperCase();
}

export const emailKey = async (email: string) => sha256Hex(email.trim().toLowerCase());

export async function getOrg(ctx: any, token: string): Promise<Organizer | null> {
  if (!/^[a-f0-9]{40}$/.test(token)) return null;
  return normOrg((await store(ctx).get(`org/${token}`, { type: "json" })) as Organizer | null);
}

export async function putOrg(ctx: any, o: Organizer) {
  o.updated_at = new Date().toISOString();
  await store(ctx).setJSON(`org/${o.token}`, o);
}

export async function orgBySlug(ctx: any, slug: string): Promise<Organizer | null> {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const t = await store(ctx).get(`slug/${slug}`);
  return t ? getOrg(ctx, String(t)) : null;
}

export async function listOrgs(ctx: any): Promise<Organizer[]> {
  const s = store(ctx);
  const { blobs } = await s.list({ prefix: "org/" });
  const out: Organizer[] = [];
  for (const b of blobs) {
    const o = normOrg((await s.get(b.key, { type: "json" })) as Organizer | null);
    if (o) out.push(o);
  }
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function listJoins(ctx: any, orgToken: string): Promise<Join[]> {
  const s = store(ctx);
  const { blobs } = await s.list({ prefix: `join/${orgToken}/` });
  const out: Join[] = [];
  for (const b of blobs) {
    const j = normJoin((await s.get(b.key, { type: "json" })) as Join | null);
    if (j) out.push(j);
  }
  return out.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function putJoin(ctx: any, j: Join) {
  j.updated_at = new Date().toISOString();
  await store(ctx).setJSON(`join/${j.org}/${await emailKey(j.email)}`, j);
}

/** Guests per departure: each sign-up counts as its party size (1 or 2). The organizer is not counted. */
export function tally(joins: Join[]): Record<string, number> {
  const t: Record<string, number> = {};
  for (const j of joins) for (const d of j.departures) t[d] = (t[d] ?? 0) + j.party;
  return t;
}

/** How many people coming on their own said they're open to a roommate. */
export function roommateCount(joins: Join[]): number {
  return joins.filter((j) => j.party === 1 && j.roommate).length;
}

export function groupOf(o: Organizer, dep: string): GroupState {
  return o.groups[dep] ?? { status: "forming" };
}

/** The organizer's picked dates, in date order (old single-date rallies included). Empty when friends decide. */
export function orgDates(o: Organizer): string[] {
  const l = o.departure_prefs?.length ? o.departure_prefs : o.departure_pref ? [o.departure_pref] : [];
  return [...new Set(l)].filter((d) => DEP[d]).sort();
}

/** A rally travels together on ONE departure (Mike, 15 Dec 2026: "A rally can't fill a second departure nor have a
 *  code that works for one. The whole point is to travel with your friends, not on two separate departures.").
 *  Friends may pick several dates while the rally forms; the first departure to reach GROUP_MIN (a rate rally: the
 *  first date anyone asks to book) becomes the rally's departure and no other can go on. Returns that departure, or "" while the rally is still forming. A closed group
 *  (did not reach GROUP_MIN deposits) does not hold the rally. */
export function rallyDeparture(o: Organizer): string {
  return Object.entries(o.groups)
    .filter(([, g]) => g.status === "waiting_code" || g.status === "on" || g.status === "confirmed")
    .sort(([, a], [, b]) => String(a.reached_at ?? "").localeCompare(String(b.reached_at ?? "")))[0]?.[0] ?? "";
}

/** The dates a friend may tick on the rally page: the rally's departure once it has one, otherwise the organizer's
 *  picked dates, otherwise every departure. */
export function joinableDates(o: Organizer): string[] {
  const held = rallyDeparture(o);
  if (held) return [held];
  const picked = orgDates(o);
  return picked.length ? picked : DEPARTURES.map((d) => d.code);
}

// ---------- departures and dates ----------

export const DEP: Record<string, Departure> = Object.fromEntries(DEPARTURES.map((d) => [d.code, d]));
export const isDep = (c: string) => Object.prototype.hasOwnProperty.call(DEP, c);
export const isWest = (c: string) => DEP[c]?.dir === "Westbound";
/** R662702 → "2701E", for systems still on the old numbers (the club-kit Worker until its next deploy). */
export function oldDepCode(c: string): string {
  const m = /^R6627(\d\d)$/.exec(c);
  if (!m) return c;
  const n = Number(m[1]);
  return `27${String(Math.ceil(n / 2)).padStart(2, "0")}${n % 2 ? "W" : "E"}`;
}

/** Departure numbers changed on 15 Dec 2026 (Mike): 2701W/2701E ... 2708W/2708E became R662701 ... R662716,
 *  by date, westbound odd and eastbound even. Records saved, pages cached and Workers still sending the old
 *  numbers are read as the new ones. Returns "" for anything that isn't a departure. */
export function depCode(c: unknown): string {
  const s = String(c ?? "").trim().toUpperCase();
  if (isDep(s)) return s;
  const m = /^270([1-8])([WE])$/.exec(s);
  if (!m) return "";
  const n = Number(m[1]) * 2 - (m[2] === "W" ? 1 : 0);
  return `R6627${String(n).padStart(2, "0")}`;
}
const reKey = <T,>(r: Record<string, T> | undefined) =>
  r ? Object.fromEntries(Object.entries(r).map(([k, v]) => [depCode(k) || k, v])) : r;
export function normOrg(o: Organizer | null): Organizer | null {
  if (!o) return o;
  o.groups = reKey(o.groups) ?? {};
  if (o.departure_pref) o.departure_pref = depCode(o.departure_pref) || o.departure_pref;
  if (o.departure_prefs) o.departure_prefs = [...new Set(o.departure_prefs.map((d) => depCode(d) || d))];
  return o;
}
export function normJoin(j: Join | null): Join | null {
  if (!j) return j;
  j.departures = [...new Set((j.departures ?? []).map((d) => depCode(d) || d))];
  j.code_sent = reKey(j.code_sent);
  return j;
}
/** "Apr 12–22, 2027, westbound (Chicago to Santa Monica)" */
export function depText(code: string): string {
  const d = DEP[code];
  if (!d) return code;
  const [sm] = d.start.split(" "), [em, ed] = d.end.split(" ");
  const range = sm === em ? `${d.start}–${ed}` : `${d.start}–${d.end}`;
  return `${range}, 2027, ${d.dir.toLowerCase()} (${d.route})`;
}
/** "Chicago to Santa Monica" */
export const depRoute = (code: string): string => DEP[code]?.route ?? "";
/** "May 9", a departure's first day. */
export const depStart = (code: string): string => DEP[code]?.start ?? code;
export function depShort(code: string): string {
  const d = DEP[code];
  if (!d) return code;
  const [sm] = d.start.split(" "), [em, ed] = d.end.split(" ");
  return `${sm === em ? `${d.start}–${ed}` : `${d.start}–${d.end}`}, 2027`;
}

/** "2027-03-14" for a departure's first day (all departures are in 2027). */
export function depStartIso(code: string): string {
  const d = DEP[code];
  if (!d) return "";
  const [mon, day] = d.start.split(" ");
  const m = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].indexOf(mon) + 1;
  return m ? `2027-${String(m).padStart(2, "0")}-${String(Number(day)).padStart(2, "0")}` : "";
}

/** End (23:59 Central) of the 3rd business day after `from`: weekdays only, US federal holidays skipped. A code
 *  sent on a Monday books through Thursday; one sent on Friday or the weekend books through Wednesday. */
export function bookByFrom(from: Date, termsAcceptedAt?: string): string {
  if (termsAcceptedAt && termsAcceptedAt < OLD_TERMS_BEFORE) return endOfCentralDay(new Date(from.getTime() + OLD_BOOK_DAYS * 86400000));
  const ymdOf = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  // Walk calendar days from the Central date of `from`, at noon UTC so a day step never skips or repeats a date.
  let day = new Date(`${ymdOf(from)}T12:00:00Z`);
  let left = BOOK_BUSINESS_DAYS;
  while (left > 0) {
    day = new Date(day.getTime() + 86400000);
    const ymd = day.toISOString().slice(0, 10);
    const dow = day.getUTCDay();
    if (dow !== 0 && dow !== 6 && !HOLIDAYS.has(ymd)) left--;
  }
  return endOfCentralDay(day);
}
/** 23:59 Central on the Central date of `d`. */
function endOfCentralDay(d0: Date): string {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d0);
  // 23:59 Central: try both offsets (CDT -5, CST -6) and keep the one that lands on that date.
  for (const off of ["-05:00", "-06:00"]) {
    const d = new Date(`${ymd}T23:59:00${off}`);
    const back = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).format(d);
    if (back.startsWith(ymd) && back.endsWith("23")) return d.toISOString();
  }
  return new Date(`${ymd}T23:59:00-06:00`).toISOString();
}
export function niceDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "long", month: "long", day: "numeric" }).format(new Date(iso));
}

// ---------- text helpers ----------

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export const validEmail = (e: string) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(e) && e.length <= 200;

/** True when a note has a web address in it. The /groups form asks the organizer to take it out (cutting it
 *  silently left half-sentences like "See and bold."). */
export const hasLink = (m: string) => /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(com|net|org|io|co|us|info|biz|ly|me)\b/i.test(m);

/** Organizer notes go on a public page: no links, no markup, one paragraph, 500 characters. */
export function cleanMessage(m: string): string {
  return m.replace(/\bhttps?:\/\/\S+/gi, "").replace(/\bwww\.\S+/gi, "").replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim().slice(0, 500);
}
export const firstName = (n: string) => (n.trim().split(/\s+/)[0] || "Your friend").slice(0, 40);

/** Rally links use the live site in production and the test site's own address everywhere else, so a test
 *  deploy's emails point at pages that exist there. Every rally function calls useBase() first. */
let BASE = SITE;
let PROD = true;
export function useBase(req: Request, ctx: any) {
  PROD = isProduction(ctx);
  BASE = PROD ? SITE : new URL(req.url).origin;
}
/** False on a test copy (branch deploy or deploy preview). Test copies skip the spam check, send no real email
 *  and keep every email in a test outbox at /rally-outbox instead. Set by useBase(). */
export const isLive = () => PROD;
/** Cloudflare's public always-pass test sitekey, used on test copies (the live key only works on the live domain). */
export const TEST_SITEKEY = "1x00000000000000000000AA";
export const base = () => BASE;
/** Rally admin: on work.pickle.tours for the live site (Mike, 18 Dec 2026); a test copy keeps its own. */
export const adminUrl = () => (PROD ? "https://work.pickle.tours/rally-admin" : `${BASE}/rally-admin`);
export const rallyUrl = (o: Organizer) => `${BASE}/rally/${o.slug}`;
export const orgPageUrl = (o: Organizer) => `${BASE}/rally/${o.slug}/me?k=${o.token}`;
export const flyerUrl = (o: Organizer) => `${BASE}/rally/${o.slug}/flyer`;
export const tagged = (o: Organizer, via: string) => `${rallyUrl(o)}?via=${encodeURIComponent(via)}`;

export function shareText(o: Organizer, url: string) {
  if (isCodeRally(o)) return `${o.first} is rallying a group for the Route 66 Pickleball Tour in 2027. Book with our rally code ${o.rally_code?.code ?? ""} for the group discount. Every booking makes it bigger for all of us: ${url}`;
  if (isRateRally(o)) return `${o.first} is rallying a group for the Route 66 Pickleball Tour in 2027. Sign up for the dates you could make and you'll get a code of your own to book with. The more of us who book, the bigger the group discount for everyone: ${url}`;
  return `${o.first} is rallying a group for the Route 66 Pickleball Tour in 2027. Tick the dates you could make. It's not a booking and costs nothing: ${url}`;
}
/** Goes to social media and club newsletters, so a rate rally's post names no dollar amounts. */
export function postText(o: Organizer) {
  if (isCodeRally(o)) return `Who's up for Route 66? I'm getting a group together for the Route 66 Pickleball Tour in 2027: 11 days by motorcoach from Chicago to Santa Monica, with pickleball along the way. We're traveling together on ${depShort(rallyDeparture(o))}. Book with our rally code ${o.rally_code?.code ?? ""} for the group discount. Every booking makes the discount bigger for all of us, and everyone gets the group's final discount before balances are due. Details and booking on my rally page: ${tagged(o, "post")}`;
  if (isRateRally(o)) return `Who's up for Route 66? I'm getting a group together for the Route 66 Pickleball Tour in 2027: 11 days by motorcoach from Chicago to Santa Monica, with pickleball along the way. Sign up on my rally page for the dates you could make, and you'll get a code of your own to book with whenever you're ready. The more of us who book, the bigger the group discount for everyone, and we all get the group's final discount before our balances are due: ${tagged(o, "post")}`;
  return `Who's up for Route 66? I'm getting a group together for the Route 66 Pickleball Tour in 2027: 11 days by motorcoach from Chicago to Santa Monica, with pickleball along the way. Tick the dates you could make on my rally page. It's not a booking and there's nothing to pay unless 12 of us pick the same dates: ${tagged(o, "post")}`;
}

export function clientIp(req: Request): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-nf-client-connection-ip") || "";
}

export async function turnstileOk(req: Request, token: string): Promise<boolean> {
  if (!PROD) return true; // test copy: no spam check
  const secret = Netlify.env.get("TURNSTILE_SECRET");
  if (!secret) { await problem("rally: TURNSTILE_SECRET not set"); return false; }
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token.slice(0, 2048));
  const ip = clientIp(req);
  if (ip) body.append("remoteip", ip);
  const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body })
    .then((r) => r.json()).catch(() => ({ success: false }));
  return !!v.success;
}

// ---------- email ----------

export const NOTIFY_TO = () => Netlify.env.get("RALLY_NOTIFY_TO") || "hello@pickle.tours";

export interface Mail { to: string; subject: string; html: string; text: string; reply_to?: string; headers?: Record<string, string> }

/** Send through Resend. Outside production every subject starts with [TEST]. Returns true when Resend took it. */
/** Test copies keep every email here instead of sending it. Newest first on /rally-outbox. */
export interface OutboxMail { to: string; subject: string; html: string; text: string; at: string }
async function toOutbox(ctx: any, m: Mail) {
  const at = new Date().toISOString();
  const o: OutboxMail = { to: m.to, subject: "[TEST] " + m.subject, html: m.html, text: m.text, at };
  await store(ctx).setJSON(`outbox/${at}-${Math.random().toString(36).slice(2, 8)}`, o);
}
export async function listOutbox(ctx: any): Promise<OutboxMail[]> {
  const { blobs } = await store(ctx).list({ prefix: "outbox/" });
  const out: OutboxMail[] = [];
  for (const b of blobs) { const v = await store(ctx).get(b.key, { type: "json" }); if (v) out.push(v as OutboxMail); }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}

export async function send(ctx: any, m: Mail): Promise<boolean> {
  if (!isProduction(ctx)) { await toOutbox(ctx, m); return true; }
  const rk = Netlify.env.get("RESEND_API_KEY");
  if (!rk) { await problem("rally: RESEND_API_KEY not set"); return false; }
  const subject = (isProduction(ctx) ? "" : "[TEST] ") + m.subject;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Pickle Dot Tours <noreply@pickle.tours>", to: [m.to], reply_to: m.reply_to ?? "hello@pickle.tours",
      subject, html: m.html, text: m.text, ...(m.headers ? { headers: m.headers } : {}),
    }),
  }).catch(() => null);
  if (!r || !r.ok) {
    await problem(`rally: Resend ${r?.status} ${r ? (await r.text()).slice(0, 300) : "network"}`);
    return false;
  }
  return true;
}

/** Send up to 100 emails in one call (Resend batch). Returns how many Resend took. */
export async function sendBatch(ctx: any, mails: Mail[]): Promise<number> {
  if (!mails.length) return 0;
  if (!isProduction(ctx)) { for (const m of mails) await toOutbox(ctx, m); return mails.length; }
  const rk = Netlify.env.get("RESEND_API_KEY");
  if (!rk) { await problem("rally: RESEND_API_KEY not set"); return 0; }
  const pre = isProduction(ctx) ? "" : "[TEST] ";
  let ok = 0;
  for (let i = 0; i < mails.length; i += 100) {
    const chunk = mails.slice(i, i + 100).map((m) => ({
      from: "Pickle Dot Tours <noreply@pickle.tours>", to: [m.to], reply_to: m.reply_to ?? "hello@pickle.tours",
      subject: pre + m.subject, html: m.html, text: m.text, ...(m.headers ? { headers: m.headers } : {}),
    }));
    const r = await fetch("https://api.resend.com/emails/batch", {
      method: "POST", headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" }, body: JSON.stringify(chunk),
    }).catch(() => null);
    if (r && r.ok) ok += chunk.length;
    else await problem(`rally: Resend batch ${r?.status} ${r ? (await r.text()).slice(0, 300) : "network"}`);
  }
  return ok;
}
