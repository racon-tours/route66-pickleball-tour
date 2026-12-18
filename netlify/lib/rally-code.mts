import {
  type Organizer, oldDepCode, putOrg, putJoin, listJoins, groupOf, bookByFrom, depStartIso, send, sendBatch, sha256Hex,
  isRateRally, getOrg, rallyDeparture, RATE_STEP, NOTIFY_TO,
} from "./rally.mts";
import { codeEmail, orgCodeSentEmail, orgRateLockedEmail, teamRateLockedEmail } from "./rally-emails.mts";
import { problem } from "./problem.mts";

/**
 * Group codes: sending one (by hand from rally admin, or automatically from the club-kit Worker), and asking the
 * Worker to make one when a departure reaches 12 (a rate rally: when someone presses "Book this date"). Automatic codes
 * are on only when LEADER_HOOK_KEY is set; with it unset nothing is asked. Rate rallies also need RALLY_RATE_CODES=on
 * before the Worker is asked for their $100 code; until then the team makes it in WeTravel and sends it from rally admin.
 * Codes live only in Netlify Blobs.
 */
/** Rate rallies' codes are asked of the Worker only when RALLY_RATE_CODES is "on" (the Worker must know the amount field). */
export const rateCodesOn = () => (Netlify.env.get("RALLY_RATE_CODES") || "").trim().toLowerCase() === "on";
export const leaderHookKey = () => (Netlify.env.get("LEADER_HOOK_KEY") || "").trim();
export const autoCodesOn = () => leaderHookKey().length >= 16;
const hookUrl = () => Netlify.env.get("LEADER_HOOK_URL") || "https://kit.pickle.tours/leader-signup";

/** When a rally starts: the Worker adds the organizer's row to the "Group Organizers" tab of the R66-2027 Guests
 *  sheet with a new random code (Mike, 14 Dec 2026: the code is made on the sheet when the rally is created, never
 *  typed in rally admin). Never throws. */
export async function registerRally(o: Organizer): Promise<boolean> {
  if (!autoCodesOn()) return false;
  try {
    const r = await fetch(hookUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${leaderHookKey()}` },
      body: JSON.stringify({ name: o.name, email: o.email, phone: o.phone, departure: "", rally: o.slug }),
      signal: AbortSignal.timeout(8000),
    });
    const b = (await r.json().catch(() => null)) as { ok?: boolean } | null;
    if (!r.ok || !b?.ok) await problem(`rally start ${o.slug}: organizer row not made, HTTP ${r.status}`);
    return r.ok && !!b?.ok;
  } catch (e) {
    await problem(`rally start ${o.slug}: organizer row not made: ${(e as Error).message}`);
    return false;
  }
}

/** Ask the Worker to make the group code in the booking system. `amount` (dollars per person) is sent only for rate
 *  rallies, whose code is RATE_STEP rather than the Worker's usual amount. Never throws; a repeat for the same departure
 *  is harmless. */
export async function requestGroupCode(o: Organizer, dep: string, amount?: number): Promise<boolean> {
  if (!autoCodesOn()) return false;
  try {
    const r = await fetch(hookUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${leaderHookKey()}` },
      // The club-kit Worker reads the old departure numbers until its next deploy (it accepts both after that).
      body: JSON.stringify({ name: o.name, email: o.email, phone: o.phone, departure: oldDepCode(dep), rally: o.slug, ...(amount ? { amount } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    const b = (await r.json().catch(() => null)) as { ok?: boolean } | null;
    if (!r.ok || !b?.ok) await problem(`rally code request ${o.slug} ${dep}: HTTP ${r.status}`);
    return r.ok && !!b?.ok;
  } catch (e) {
    await problem(`rally code request ${o.slug} ${dep}: ${(e as Error).message}`);
    return false;
  }
}

/** Constant-time check of a bearer key against LEADER_HOOK_KEY. */
export async function hookKeyOk(req: Request): Promise<boolean> {
  if (!autoCodesOn()) return false;
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!got) return false;
  const [a, b] = await Promise.all([sha256Hex(got), sha256Hex(leaderHookKey())]);
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/**
 * Put a departure's group on with this code: email it to everyone who picked the departure and hasn't had it,
 * and tell the organizer. The caller checks the group is forming or waiting for its code.
 */
export async function sendGroupCode(ctx: any, o: Organizer, dep: string, code: string): Promise<{ sent: number; total: number }> {
  const grp = groupOf(o, dep);
  const now = new Date();
  // A short group (the seat check found fewer than 13 seats left) books while seats remain: until the day before departure.
  // So does every rate rally: there is no booking window.
  const bookBy = (grp.short || isRateRally(o)) && depStartIso(dep) ? `${depStartIso(dep)}T05:00:00.000Z` : bookByFrom(now, o.terms_accepted_at ?? o.created_at);
  o.groups[dep] = { ...grp, status: "on", code, on_at: now.toISOString(), book_by: bookBy, reached_at: grp.reached_at ?? now.toISOString() };
  await putOrg(ctx, o);
  const g2 = o.groups[dep];
  const joins = (await listJoins(ctx, o.token)).filter((j) => j.departures.includes(dep) && !j.code_sent?.[dep]);
  const n = await sendBatch(ctx, joins.map((j) => codeEmail(o, j, dep, code, g2.book_by!)));
  if (n === joins.length) {
    for (const j of joins) { j.code_sent = { ...(j.code_sent ?? {}), [dep]: g2.on_at! }; await putJoin(ctx, j); }
  }
  await send(ctx, orgCodeSentEmail(o, dep, n, g2.book_by!));
  return { sent: n, total: joins.length };
}

/**
 * Rate rallies: someone on the rally page pressed "Book this date" while the rally had no departure. Locks the rally to
 * that date, asks for its RATE_STEP code (the Worker when RALLY_RATE_CODES=on, otherwise the team by email), and tells
 * the organizer. Re-reads the rally first so two presses at once can't lock two dates. Returns the rally's departure
 * afterwards ("" if it couldn't be locked) and whether this call did the locking.
 */
export async function lockRateDeparture(ctx: any, o0: Organizer, dep: string, by: string): Promise<{ dep: string; locked: boolean }> {
  const o = (await getOrg(ctx, o0.token)) ?? o0;
  const held = rallyDeparture(o);
  if (held) return { dep: held, locked: false };
  if (!isRateRally(o) || groupOf(o, dep).status !== "forming") return { dep: "", locked: false };
  o.groups[dep] = { ...groupOf(o, dep), status: "waiting_code", reached_at: new Date().toISOString(), locked_by: by };
  await putOrg(ctx, o);
  o0.groups = o.groups;
  const auto = rateCodesOn() && (await requestGroupCode(o, dep, RATE_STEP));
  if (!auto) await send(ctx, { ...teamRateLockedEmail(o, dep, by, rateCodesOn()), to: NOTIFY_TO() });
  await send(ctx, orgRateLockedEmail(o, dep, by));
  return { dep, locked: true };
}
