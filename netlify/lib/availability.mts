/**
 * Today's availability by email (Mike, 20 Dec 2026: "a popup that offers today's availability and pricing to your
 * email for a single opt-in email ... list the table of prices and inclusions/exclusions at the end").
 *
 * WeTravel is the only price source (Mike, 10 and 14 Dec 2026), so no price is typed anywhere. When someone asks for the
 * email, this reads every departure live and writes one line per departure into the subscriber's MailerLite fields
 * (avail_r662701 … avail_r662716, plus avail_as_of). The MailerLite email "Today's seats and prices" prints those
 * fields, so each person gets the prices, and which room types are open, as they stood the moment they signed up.
 *
 *   Prices: the public trip JSON WeTravel's own checkout reads (as lib/trip-prices.mts): each package's price per
 *           person, less the trip's seasonal adjustment where WeTravel applies it per date (recurring trips).
 *   Open or sold out: the same public overview's trip_status and package_status (per room type). WeTravel's public
 *           data has no seat count (and the club-kit Worker has no /rally-seats endpoint, checked 21 Dec 2026), so
 *           the email says which room types are still open, not how many seats are left.
 * Anything unexpected gives a line that sends the reader to the live page instead of a wrong number.
 */
import { DEPARTURES } from "./site-shell.mts";

const WT = "https://book.pickle.tours";
const ORG = 2730022;

/** WeTravel trip per departure, as on the home page's Book buttons (data-dep → data-uuid). */
export const TRIP: Record<string, string> = {
  R662701: "4880040117", R662703: "7025544445", R662705: "8488494992", R662707: "0994727787",
  R662709: "9015262220", R662711: "8791621066", R662713: "9719835381", R662715: "9003825910",
  R662702: "0926797090", R662704: "2580885370", R662706: "1925332560", R662708: "8426337646",
  R662710: "1171913228", R662712: "0108805606", R662714: "3335504673", R662716: "7516339271",
};


export const fieldKey = (dep: string) => `avail_${dep.toLowerCase()}`;

const getJson = async (path: string): Promise<any> => {
  const r = await fetch(WT + path, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`${path} answered ${r.status}`);
  return r.json();
};

const usd = (dollars: number) => "$" + dollars.toLocaleString("en-US");

type Pkg = { name: string; dollars: number; open: boolean };

/** Per-person price of each package a traveler can pick, cheapest adjustment date applied on a recurring trip. */
export async function packages(uuid: string): Promise<{ pkgs: Pkg[]; onSale: boolean; soldOut?: boolean } | null> {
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
  const open = (st: unknown) => Array.isArray(st) ? st.includes("available") : true; // no status read as open
  const pkgs: Pkg[] = (t.options || [])
    .filter((x: any) => x?.type === "package" && !x.hidden_from_travelers && Number.isFinite(x.price) && x.price > 0)
    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0))
    .map((x: any) => ({ name: String(x.name || "").replace(/\s+/g, " ").trim().slice(0, 40), dollars: Math.round((x.price + best) / 100),
      open: open(o?.package_status?.[String(x.id)]) }));
  if (!pkgs.length || pkgs.some((p) => !p.name || p.dollars < 1000 || p.dollars > 50000)) return null;
  return { pkgs, onSale: true, soldOut: !open(o?.trip_status) || pkgs.every((p) => !p.open) };
}

/** One line per departure, e.g. "Two Players $8,495 · Single Player $10,995 · Player + Companion: sold out". */
export async function availabilityFields(now = new Date()): Promise<{ fields: Record<string, string>; read: number }> {
  const fields: Record<string, string> = {};
  let read = 0;
  await Promise.all(DEPARTURES.map(async (d) => {
    const uuid = TRIP[d.code];
    let line = "See today's prices at route66pickleballtour.com";
    try {
      const p = uuid ? await packages(uuid) : null;
      if (p && !p.onSale) line = "No longer on sale";
      else if (p?.soldOut) { line = "Sold out (waitlist open at checkout)"; read++; }
      else if (p) {
        line = p.pkgs.map((x) => x.open ? `${x.name} ${usd(x.dollars)}` : `${x.name}: sold out`).join(" · ");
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

export type Fare = { name: string; dollars: number; open: boolean };

/** Every fare type per trip for the date rows on /availability (Mike, 21 Dec 2026); null when a trip can't be read. */
export async function fares(uuids: string[]): Promise<Record<string, Fare[] | null>> {
  const out: Record<string, Fare[] | null> = {};
  await Promise.all(uuids.map(async (u) => {
    const p = await packages(u).catch(() => null);
    out[u] = p?.onSale ? p.pkgs.map((x) => ({ ...x, open: x.open && !p.soldOut })) : null;
  }));
  return out;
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

// ---------- Confirm link in the double opt-in email (Mike, 21 Dec 2026) ----------
// /availability?c=<subscriber id>.<signature>: the page posts the token to /api/avail-confirm, which adds the reader to
// Postcards from the Kitchen. Separate key from the On the Road link, so one token can't be used for the other.

async function confirmKey(): Promise<CryptoKey> {
  const secret = "avail-confirm:" + (Netlify.env.get("MAILERLITE_API_KEY") || "");
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

export async function confirmToken(subscriberId: string): Promise<string> {
  const sig = await crypto.subtle.sign("HMAC", await confirmKey(), new TextEncoder().encode(subscriberId));
  return `${subscriberId}.${b64url(sig).slice(0, 32)}`;
}

/** The subscriber id a confirm token was made for, or "" if it doesn't check out. */
export async function confirmSubscriber(token: string): Promise<string> {
  const m = /^(\d{6,24})\.([A-Za-z0-9_-]{32})$/.exec(String(token || ""));
  if (!m) return "";
  const want = await confirmToken(m[1]);
  let diff = want.length ^ token.length;
  for (let i = 0; i < Math.min(want.length, token.length); i++) diff |= want.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0 ? m[1] : "";
}
