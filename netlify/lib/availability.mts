/**
 * Today's availability by email (Mike, 20 Dec 2026: "a popup that offers today's availability and pricing to your
 * email for a single opt-in email ... list the table of prices and inclusions/exclusions at the end").
 *
 * WeTravel is the only price source (Mike, 10 and 14 Dec 2026), so no price is typed anywhere. When someone asks for the
 * email, this reads every departure live and writes one line per departure into the subscriber's MailerLite fields
 * (avail_r662701 … avail_r662716, plus avail_as_of). The MailerLite email "Today's seats and prices" prints those
 * fields, so each person gets the prices and seats as they stood the moment they signed up.
 *
 *   Prices: the public trip JSON WeTravel's own checkout reads (as lib/trip-prices.mts): each package's price per
 *           person, less the trip's seasonal adjustment where WeTravel applies it per date (recurring trips).
 *   Seats:  the club-kit Worker's /rally-seats (it holds the WeTravel key), the same read as the rally seat check,
 *           copied every 15 minutes by functions/avail-seats.mts. If no copy under 3 hours old exists, the line
 *           says nothing about seats rather than guess.
 * Anything unexpected gives a line that sends the reader to the live page instead of a wrong number.
 */
import { getStore } from "@netlify/blobs";
import { DEPARTURES } from "./site-shell.mts";

/** Same key and number rules as lib/rally-code.mts and lib/rally.mts (kept here so this file loads on its own). */
const leaderHookKey = () => (Netlify.env.get("LEADER_HOOK_KEY") || "").trim();
const autoCodesOn = () => leaderHookKey().length >= 16;
/** "R662701" stays; old numbers from the Worker ("2701W" … "2708E") become the new ones, as rally.mts depCode(). */
function depCode(c: unknown): string {
  const s = String(c ?? "").trim().toUpperCase();
  if (/^R6627(0[1-9]|1[0-6])$/.test(s)) return s;
  const m = /^270([1-8])([WE])$/.exec(s);
  if (!m) return "";
  return `R6627${String(Number(m[1]) * 2 - (m[2] === "W" ? 1 : 0)).padStart(2, "0")}`;
}

const WT = "https://book.pickle.tours";
const ORG = 2730022;

/** WeTravel trip per departure, as on the home page's Book buttons (data-dep → data-uuid). */
export const TRIP: Record<string, string> = {
  R662701: "4880040117", R662703: "7025544445", R662705: "8488494992", R662707: "0994727787",
  R662709: "9015262220", R662711: "8791621066", R662713: "9719835381", R662715: "9003825910",
  R662702: "0926797090", R662704: "2580885370", R662706: "1925332560", R662708: "8426337646",
  R662710: "1171913228", R662712: "0108805606", R662714: "3335504673", R662716: "7516339271",
};

/** Seats left at or under this read "Only N seats left"; above it, "Seats available". */
export const FEW_SEATS = 12;

export const fieldKey = (dep: string) => `avail_${dep.toLowerCase()}`;

const getJson = async (path: string): Promise<any> => {
  const r = await fetch(WT + path, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`${path} answered ${r.status}`);
  return r.json();
};

const usd = (dollars: number) => "$" + dollars.toLocaleString("en-US");

type Pkg = { name: string; dollars: number };

/** Per-person price of each package a traveler can pick, cheapest adjustment date applied on a recurring trip. */
export async function packages(uuid: string): Promise<{ pkgs: Pkg[]; onSale: boolean } | null> {
  const [t, o] = await Promise.all([getJson(`/v1/bookings/trips/${uuid}`), getJson(`/v2/bookings/trips/${uuid}/overview`)]);
  if (t?.organizer_id !== ORG || t.deactivated || t.archived || t.listing_status !== "public") return null;
  const dates: string[] = (o?.available || []).filter((d: any) => /^\d{4}-\d{2}-\d{2}$/.test(String(d)));
  if (!dates.length) return { pkgs: [], onSale: false };
  const adj = t.recurring ? (t.seasonal_adjustments || []) : [];
  if (adj.some((a: any) => a?.type !== "amount" || !Number.isFinite(a.amount) || ![1, -1].includes(a.price_change))) return null;
  const shift = (d: string) => adj
    .filter((a: any) => String(a.start_date) <= d && d <= String(a.end_date))
    .reduce((s: number, a: any) => s + a.price_change * a.amount, 0);
  const best = Math.min(...dates.map(shift));
  const pkgs: Pkg[] = (t.options || [])
    .filter((x: any) => x?.type === "package" && !x.hidden_from_travelers && Number.isFinite(x.price) && x.price > 0)
    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0))
    .map((x: any) => ({ name: String(x.name || "").replace(/\s+/g, " ").trim().slice(0, 40), dollars: Math.round((x.price + best) / 100) }));
  if (!pkgs.length || pkgs.some((p) => !p.name || p.dollars < 1000 || p.dollars > 50000)) return null;
  return { pkgs, onSale: true };
}

/** Seats left per departure (R6627xx keys) straight from the Worker, or null. The Worker reads all 16 trips from
 *  WeTravel, which takes longer than a sign-up can wait, so functions/avail-seats.mts calls this every 15 minutes
 *  and keeps the answer in the "availability" blob store; a sign-up reads that copy (seatsCached). */
export async function seatsLeft(timeoutMs = 25000): Promise<Record<string, number> | null> {
  if (!autoCodesOn()) { console.warn("availability: LEADER_HOOK_KEY not set, so seats can't be read"); return null; }
  try {
    const base = new URL(Netlify.env.get("LEADER_HOOK_URL") || "https://kit.pickle.tours/leader-signup").origin;
    const r = await fetch(base + "/rally-seats", { headers: { Authorization: `Bearer ${leaderHookKey()}` }, signal: AbortSignal.timeout(timeoutMs) });
    const b = (await r.json().catch(() => null)) as { ok?: boolean; seats?: Record<string, number> } | null;
    if (!r.ok || !b?.ok || !b.seats) {
      console.warn(`availability: seats not read, HTTP ${r.status}, ok=${b?.ok}, keys=${Object.keys(b || {}).join(",").slice(0, 120)}`);
      return null;
    }
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(b.seats)) { const c = depCode(k); if (c && Number.isFinite(v)) out[c] = Math.max(0, Math.floor(v)); }
    if (!Object.keys(out).length) console.warn("availability: seat answer had no departures I know:", JSON.stringify(b.seats).slice(0, 200));
    return Object.keys(out).length ? out : null;
  } catch (e) {
    console.warn("availability: seats not read:", (e as Error).message);
    return null;
  }
}

/** Seat copy kept by functions/avail-seats.mts, if it is under SEATS_MAX_AGE old. */
export const SEATS_MAX_AGE = 3 * 3600_000;
export async function seatsCached(): Promise<Record<string, number> | null> {
  try {
    const c = (await getStore("availability").get("seats", { type: "json" })) as { at?: number; seats?: Record<string, number> } | null;
    if (c?.seats && c.at && Date.now() - c.at < SEATS_MAX_AGE) return c.seats;
  } catch (e) {
    console.warn("availability: seat copy not read:", (e as Error).message);
  }
  return null;
}
export async function saveSeats(seats: Record<string, number>): Promise<void> {
  await getStore("availability").setJSON("seats", { at: Date.now(), seats });
}

function seatText(n: number | undefined): string {
  if (typeof n !== "number") return "";
  if (n <= 0) return "Sold out (waitlist open at checkout)";
  if (n <= FEW_SEATS) return `Only ${n} seat${n === 1 ? "" : "s"} left`;
  return "Seats available";
}

/** One line per departure, e.g. "Two Players $8,495 · Single Player $10,995 · Player + Companion $8,295 · Seats available". */
export async function availabilityFields(now = new Date()): Promise<{ fields: Record<string, string>; read: number }> {
  const seats = await seatsCached();
  const fields: Record<string, string> = {};
  let read = 0;
  await Promise.all(DEPARTURES.map(async (d) => {
    const uuid = TRIP[d.code];
    let line = "See today's prices at route66pickleballtour.com";
    try {
      const p = uuid ? await packages(uuid) : null;
      if (p && !p.onSale) line = "No longer on sale";
      else if (p) {
        const s = seatText(seats?.[d.code]);
        line = (s.startsWith("Sold out") ? [s] : [...p.pkgs.map((x) => `${x.name} ${usd(x.dollars)}`), s]).filter(Boolean).join(" · ");
        read++;
      }
    } catch { /* keep the fallback line */ }
    fields[fieldKey(d.code)] = line;
  }));
  fields.avail_as_of = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  }).format(now) + " Central";
  return { fields, read };
}

// ---------- On the Road link in the email ----------

/** HMAC key for the On the Road link, derived from the MailerLite key so no new secret is needed. */
async function otrKey(): Promise<CryptoKey> {
  const secret = "otr-join:" + (Netlify.env.get("MAILERLITE_API_KEY") || "");
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}
const b64url = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function otrToken(subscriberId: string): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await otrKey(), new TextEncoder().encode(subscriberId));
  return `${subscriberId}.${b64url(sig).slice(0, 32)}`;
}

/** The subscriber id a token was made for, or "" if it doesn't check out. */
export async function otrSubscriber(token: string): Promise<string> {
  const m = /^(\d{6,24})\.([A-Za-z0-9_-]{32})$/.exec(String(token || ""));
  if (!m) return "";
  const want = await otrToken(m[1]);
  let diff = want.length ^ token.length;
  for (let i = 0; i < Math.min(want.length, token.length); i++) diff |= want.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0 ? m[1] : "";
}
