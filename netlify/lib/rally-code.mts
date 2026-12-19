import {
  type Organizer, type Join, type PersonCode, oldDepCode, putOrg, putJoin, listJoins, groupOf, bookByFrom, depStartIso, send,
  sendBatch, sha256Hex, isRateRally, getOrg, rallyDeparture, currentRate, personCodeName, NOTIFY_TO, isCodeRally,
} from "./rally.mts";
import { codeEmail, orgCodeSentEmail, orgRateLockedEmail, personCodeEmail, teamPersonCodesEmail, teamRallyCodeEmail, rallyCodeLiveEmail } from "./rally-emails.mts";
import { problem } from "./problem.mts";
import { addToBookByReminder, removeFromJoinSeries } from "./rally-ml.mts";

/**
 * Group codes: sending one (by hand from rally admin, or automatically from the club-kit Worker), and asking the
 * Worker to make one when a departure reaches 12 (a rate rally: when someone presses "Book this date"). Automatic codes
 * are on only when LEADER_HOOK_KEY is set; with it unset nothing is asked. Rate rallies have no group code: each person
 * gets their own (issuePersonCodes), made by the Worker only when RALLY_RATE_CODES=on as well; until then the team
 * makes them in WeTravel and sends them from rally admin. Codes live only in Netlify Blobs.
 */
/** Rate rallies' codes are asked of the Worker only when RALLY_RATE_CODES is "on" (the Worker must know the amount field). Switched on 18 Dec 2026, 12:30 pm CT, after the Worker was installed from GitHub (Mike: "yes and yes"). */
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
  if (isRateRally(o)) return { sent: 0, total: 0 }; // rate rallies use personal codes (issuePersonCodes)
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
    for (const j of joins) { await addToBookByReminder(o, j, dep, code, g2.book_by!); await removeFromJoinSeries(o, j.email); }
  }
  await send(ctx, orgCodeSentEmail(o, dep, n, g2.book_by!));
  return { sent: n, total: joins.length };
}

/** Where the club-kit Worker makes a personal code: LEADER_PERSON_URL, else the leader-signup address's sibling. */
const personUrl = () => Netlify.env.get("LEADER_PERSON_URL") || hookUrl().replace(/\/leader-signup$/, "/person-code");

/** Ask the Worker to make one personal code live in WeTravel. Answers only once it is live. Never throws. */
async function makePersonCode(o: Organizer, pc: PersonCode): Promise<boolean> {
  if (!autoCodesOn() || !rateCodesOn()) return false;
  try {
    const r = await fetch(personUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${leaderHookKey()}` },
      body: JSON.stringify({ code: pc.code, depart: depStartIso(pc.dep), amount: pc.amount, uses: pc.uses }),
      signal: AbortSignal.timeout(20000),
    });
    const b = (await r.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!r.ok || !b?.ok) await problem(`rally personal code ${o.slug} ${pc.code}: HTTP ${r.status} ${String(b?.error ?? "").slice(0, 200)}`);
    return r.ok && !!b?.ok;
  } catch (e) {
    await problem(`rally personal code ${o.slug} ${pc.code}: ${(e as Error).message}`);
    return false;
  }
}

export type CodeHolder = { kind: "org" } | { kind: "join"; j: Join };
const holderOf = (o: Organizer, h: CodeHolder) => (h.kind === "org" ? o.my_code : h.j.my_code);

/**
 * Rate rallies: give everyone on the rally's departure who has no code yet their own (the organizer, and each sign-up
 * who picked the date; `only` limits it to one sign-up). Each code is worth the group discount right now. With
 * automatic codes on, the Worker makes each one and it is emailed straight away; any it couldn't make (or all, with
 * automatic codes off) go to the team in one email to make in WeTravel and send from /rally-admin. Saves the rally and
 * the sign-ups. Returns how many were emailed and how many wait for the team.
 */
export async function issuePersonCodes(ctx: any, o: Organizer, dep: string, only?: Join): Promise<{ sent: number; pending: number }> {
  if (isCodeRally(o)) return { sent: 0, pending: 0 }; // one public code for the whole rally (syncRallyCode)
  const holders: CodeHolder[] = [];
  // An organizer who started the rally after booking this departure needs no code: the team settles their discount on
  // their booking (Mike, 18 Dec 2026: "we can onboard new bookings to start a rally also").
  if (!only && !o.my_code && o.booked !== "Yes") holders.push({ kind: "org" });
  const joins = only ? [only] : await listJoins(ctx, o.token);
  for (const j of joins) if (j.departures.includes(dep) && !j.my_code) holders.push({ kind: "join", j });
  const amount = currentRate(o); // the group discount only: it never combines with the launch code (Mike, 18 Dec 2026)
  const used = new Set<string>([o.my_code?.code ?? "", ...joins.map((j) => j.my_code?.code ?? "")]);
  let sent = 0;
  const waiting: { name: string; pc: PersonCode }[] = [];
  for (const h of holders) {
    let code = personCodeName(o);
    while (used.has(code)) code = personCodeName(o);
    used.add(code);
    const pc: PersonCode = { code, dep, amount, uses: h.kind === "org" ? 1 : h.j.party, asked_at: new Date().toISOString() };
    if (h.kind === "org") o.my_code = pc; else h.j.my_code = pc;
    if (await makePersonCode(o, pc)) {
      pc.made_at = new Date().toISOString();
      if (await send(ctx, personCodeEmail(o, h.kind === "org" ? null : h.j, pc))) {
        pc.sent_at = new Date().toISOString(); sent++;
        if (h.kind === "join") await removeFromJoinSeries(o, h.j.email);
      }
    } else waiting.push({ name: h.kind === "org" ? `${o.name} (organizer)` : h.j.name, pc });
    if (h.kind === "join") await putJoin(ctx, h.j);
  }
  if (holders.some((h) => h.kind === "org")) await putOrg(ctx, o);
  if (waiting.length) await send(ctx, { ...teamPersonCodesEmail(o, dep, waiting, rateCodesOn() && autoCodesOn()), to: NOTIFY_TO() });
  return { sent, pending: waiting.length };
}

/** Rate rallies: the team made the waiting codes in WeTravel. Emails each one that hasn't gone out. */
export async function sendMadeCodes(ctx: any, o: Organizer): Promise<{ sent: number; total: number }> {
  const now = new Date().toISOString();
  let sent = 0, total = 0;
  if (o.my_code && !o.my_code.sent_at) {
    total++;
    o.my_code.made_at ??= now;
    if (await send(ctx, personCodeEmail(o, null, o.my_code))) { o.my_code.sent_at = now; sent++; }
    await putOrg(ctx, o);
  }
  for (const j of await listJoins(ctx, o.token)) {
    if (!j.my_code || j.my_code.sent_at) continue;
    total++;
    j.my_code.made_at ??= now;
    if (await send(ctx, personCodeEmail(o, j, j.my_code))) { j.my_code.sent_at = now; sent++; await removeFromJoinSeries(o, j.email); }
    await putJoin(ctx, j);
  }
  return { sent, total };
}

/** Every personal code on a rally, the organizer's first, for /rally-admin. */
export async function allPersonCodes(ctx: any, o: Organizer, joins?: Join[]): Promise<{ name: string; email: string; pc: PersonCode }[]> {
  const out = o.my_code ? [{ name: `${o.name} (organizer)`, email: o.email, pc: o.my_code }] : [];
  for (const j of joins ?? (await listJoins(ctx, o.token))) if (j.my_code) out.push({ name: j.name, email: j.email, pc: j.my_code });
  return out;
}

/**
 * Rate rallies: set the rally's one departure, either when it starts with a single date picked or when someone presses
 * "Book this date" while it has none. The departure goes straight to "on" (there is no group code: everyone gets their
 * own), bookable until the departure, and everyone on the date gets their code. Re-reads the rally first so two presses
 * at once can't lock two dates. Returns the rally's departure afterwards ("" if it couldn't be locked) and whether this
 * call did the locking. `by` is the email of whoever asked, or "" when the rally started with one date.
 */
export async function lockRateDeparture(ctx: any, o0: Organizer, dep: string, by: string): Promise<{ dep: string; locked: boolean }> {
  const o = (await getOrg(ctx, o0.token)) ?? o0;
  const held = rallyDeparture(o);
  if (held) { o0.groups = o.groups; return { dep: held, locked: false }; }
  if (!isRateRally(o) || groupOf(o, dep).status !== "forming" || !depStartIso(dep)) return { dep: "", locked: false };
  const now = new Date().toISOString();
  o.groups[dep] = { ...groupOf(o, dep), status: "on", reached_at: now, on_at: now, book_by: `${depStartIso(dep)}T05:00:00.000Z`, locked_by: by || undefined };
  await putOrg(ctx, o);
  await issuePersonCodes(ctx, o, dep);
  Object.assign(o0, o);
  if (by) await send(ctx, orgRateLockedEmail(o, dep, by));
  return { dep, locked: true };
}

/** Where the club-kit Worker makes or re-prices a rally's one code: LEADER_RALLY_CODE_URL, else /rally-code beside
 *  the leader-signup address. */
const rallyCodeUrl = () => Netlify.env.get("LEADER_RALLY_CODE_URL") || hookUrl().replace(/\/leader-signup$/, "/rally-code");

/**
 * Code rallies: make the rally's one code live in WeTravel at the group discount now, or change it to that amount
 * after a booking is counted (Mike, 18 Dec 2026: "we simply adjust its value every time someone books"). With
 * automatic codes on, the Worker does it in seconds (WeTravel has no edit, so it swaps the code for the same code at
 * the new amount). Otherwise, or if the Worker fails, the team gets one email per amount to do it by hand in WeTravel
 * and press Code is live in /rally-admin. The first time the code goes live (`tellOrg`), the organizer is emailed that
 * it works. Saves the rally. Returns "live", "same" (nothing to change) or "team".
 */
export async function syncRallyCode(ctx: any, o: Organizer, tellOrg = true): Promise<"live" | "same" | "team"> {
  const dep = rallyDeparture(o);
  if (!isCodeRally(o) || !o.rally_code || !dep) return "same";
  const rc = o.rally_code, want = currentRate(o);
  if (rc.made_at && rc.amount === want) {
    if (rc.wanted !== undefined) { delete rc.wanted; delete rc.asked_at; await putOrg(ctx, o); }
    return "same";
  }
  const first = !rc.made_at;
  let ok = false;
  if (autoCodesOn() && rateCodesOn()) {
    try {
      const r = await fetch(rallyCodeUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${leaderHookKey()}` },
        body: JSON.stringify({ code: rc.code, depart: depStartIso(dep), amount: want }),
        signal: AbortSignal.timeout(20000),
      });
      const b = (await r.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      ok = r.ok && !!b?.ok;
      if (!ok) await problem(`rally code ${o.slug} ${rc.code} to $${want}: HTTP ${r.status} ${String(b?.error ?? "").slice(0, 200)}`);
    } catch (e) {
      await problem(`rally code ${o.slug} ${rc.code} to $${want}: ${(e as Error).message}`);
    }
  }
  if (ok) {
    o.rally_code = { code: rc.code, amount: want, made_at: new Date().toISOString() };
    await putOrg(ctx, o);
    if (first && tellOrg) await send(ctx, rallyCodeLiveEmail(o));
    return "live";
  }
  if (rc.wanted !== want || !rc.asked_at) {
    rc.wanted = want;
    rc.asked_at = new Date().toISOString();
    await putOrg(ctx, o);
    await send(ctx, { ...teamRallyCodeEmail(o, dep, want, autoCodesOn() && rateCodesOn()), to: NOTIFY_TO() });
  }
  return "team";
}

/** Code rallies: the team made or changed the code in WeTravel by hand (Code is live in /rally-admin). */
export async function markRallyCodeLive(ctx: any, o: Organizer): Promise<string> {
  const rc = o.rally_code;
  if (!isCodeRally(o) || !rc) return "That rally has no rally code.";
  if (rc.wanted === undefined) return `${rc.code} is already live at $${rc.amount} per person. Nothing was changed.`;
  const first = !rc.made_at;
  o.rally_code = { code: rc.code, amount: rc.wanted, made_at: new Date().toISOString() };
  await putOrg(ctx, o);
  if (first) await send(ctx, rallyCodeLiveEmail(o));
  return `${rc.code} marked live at $${o.rally_code.amount} per person${first ? `, and ${o.first} was emailed that it works` : ""}.`;
}
