import { type Organizer, oldDepCode, putOrg, putJoin, listJoins, groupOf, bookByFrom, depStartIso, send, sendBatch, sha256Hex } from "./rally.mts";
import { codeEmail, orgCodeSentEmail } from "./rally-emails.mts";
import { problem } from "./problem.mts";

/**
 * Group codes: sending one (by hand from rally admin, or automatically from the club-kit Worker), and asking the
 * Worker to make one when a departure reaches 12. Automatic codes are on only when LEADER_HOOK_KEY is set; with it
 * unset nothing is asked and the team sends codes from rally admin as before. Codes live only in Netlify Blobs.
 */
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

/** Ask the Worker to make the group code in Tour Amigo. Never throws; a repeat for the same departure is harmless. */
export async function requestGroupCode(o: Organizer, dep: string): Promise<boolean> {
  if (!autoCodesOn()) return false;
  try {
    const r = await fetch(hookUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${leaderHookKey()}` },
      // The club-kit Worker reads the old departure numbers until its next deploy (it accepts both after that).
      body: JSON.stringify({ name: o.name, email: o.email, phone: o.phone, departure: oldDepCode(dep), rally: o.slug }),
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
  const bookBy = grp.short && depStartIso(dep) ? `${depStartIso(dep)}T05:00:00.000Z` : bookByFrom(now, o.terms_accepted_at ?? o.created_at);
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
