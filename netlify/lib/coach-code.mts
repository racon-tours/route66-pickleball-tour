/** The coach's code in WeTravel, their approval, the seat count the club-kit Worker sends back, and the featured packet. */
import { depStartIso, send, sendBatch, sha256Hex, validEmail } from "./rally.mts";
import { leaderHookKey, autoCodesOn, rateCodesOn } from "./rally-code.mts";
import { type Coach, putCoach, getCoach, OFF_PP, liveCodes, tierOf, isFeatured, isOn } from "./coach.mts";
import { liveEmail, tierEmail, packetEmail } from "./coach-pages.mts";
import { problem } from "./problem.mts";

const TEAM = () => Netlify.env.get("CLUB_ALERT_TO") || "mike@pickle.tours";

/** One call to the club-kit Worker beside /leader-signup. Null when it couldn't be reached. */
async function worker(path: string, body: unknown): Promise<any | null> {
  const hook = Netlify.env.get("LEADER_HOOK_URL") || "https://kit.pickle.tours/leader-signup";
  try {
    const r = await fetch(hook.replace(/\/leader-signup$/, path), {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${leaderHookKey()}` },
      body: JSON.stringify(body), signal: AbortSignal.timeout(20000),
    });
    return await r.json().catch(() => null);
  } catch { return null; }
}

/** At sign-up: keep the code for this coach, or say it's taken by a club, rally, ambassador or another coach. */
export async function holdCode(code: string, email: string): Promise<"held" | "taken"> {
  if (!liveCodes() || !autoCodesOn()) return "held";
  const b = await worker("/coach-code", { action: "hold", code, email });
  if (b?.taken) return "taken";
  if (!b?.ok) await problem(`coach code ${code}: couldn't be checked at sign-up; Approve checks it again`);
  return "held";
}
export async function releaseCode(c: Coach) {
  if (liveCodes() && autoCodesOn()) await worker("/coach-code", { action: "release", code: c.code, email: c.email });
}
/** Take a live code out of WeTravel. */
export async function codeOff(c: Coach): Promise<boolean> {
  if (!liveCodes()) return true;
  const b = autoCodesOn() ? await worker("/coach-code", { action: "off", code: c.code }) : null;
  if (!b?.ok) await problem(`coach code ${c.code}: couldn't be switched off: ${String(b?.error ?? "no answer").slice(0, 200)}`);
  return !!b?.ok;
}

/** Put the code on the group's departure at $500 per person. The Worker's /rally-code does it, and counts its bookings. */
async function makeCode(c: Coach): Promise<boolean> {
  if (!liveCodes()) return true;
  if (!autoCodesOn() || !rateCodesOn()) { await problem(`coach code ${c.code}: automatic codes are off; make it in WeTravel by hand`); return false; }
  const hook = Netlify.env.get("LEADER_HOOK_URL") || "https://kit.pickle.tours/leader-signup";
  try {
    const r = await fetch(Netlify.env.get("LEADER_RALLY_CODE_URL") || hook.replace(/\/leader-signup$/, "/rally-code"), {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${leaderHookKey()}` },
      body: JSON.stringify({ code: c.code, depart: depStartIso(c.dep), amount: OFF_PP, kind: "coach" }), signal: AbortSignal.timeout(20000),
    });
    const b = (await r.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (r.ok && b?.ok) return true;
    await problem(`coach code ${c.code}: HTTP ${r.status} ${String(b?.error ?? "").slice(0, 200)}`);
  } catch (e) { await problem(`coach code ${c.code}: ${(e as Error).message}`); }
  return false;
}

export async function approveCoach(ctx: any, c: Coach, by = "", checked?: Coach["checked"]): Promise<{ ok: boolean; code: string; error?: string }> {
  if (isOn(c) && c.code_live_at) return { ok: true, code: c.code };
  if (!(await makeCode(c))) return { ok: false, code: c.code, error: "The code couldn't be made, so nothing was switched on." };
  c.approved_at = c.code_live_at = new Date().toISOString();
  if (by) c.approved_by = by;
  if (checked) c.checked = checked;
  delete c.off_at;
  await putCoach(ctx, c);
  await send(ctx, liveEmail(c));
  return { ok: true, code: c.code };
}

/** Bookings made with the code. A drop in the count is saved too, because courts and free seats depend on it. */
export async function countCoach(ctx: any, c0: Coach, raw: { id: string; email: string; guests: number }[]) {
  const c = (await getCoach(ctx, c0.token)) ?? c0, before = c.seats;
  c.orders = raw.filter((o) => o.guests > 0).map((o) => ({ id: o.id, guests: o.guests, ...(o.email.trim().toLowerCase() === c.email ? { coach: true } : {}) }));
  c.seats = c.orders.reduce((n, o) => n + o.guests, 0);
  c.seats_at = new Date().toISOString();
  const t = tierOf(c.seats)?.at ?? 0, news = t > (c.told_tier ?? 0);
  if (news) c.told_tier = t;
  await putCoach(ctx, c);
  if (news) { await send(ctx, tierEmail(c, c.email)); await send(ctx, tierEmail(c, TEAM())); }
  if ((tierOf(before)?.at ?? 0) > t) await problem(`coach ${c.name} (${c.code}) dropped from ${before} to ${c.seats} seats; check their courts and free seats`);
  return { count: c.seats };
}

/**
 * The featured coach's packet, to every passenger on the departure (Mike, 23 Dec 2026: "once they hit 24 they become a
 * featured coach on the tour and every passenger on the departure gets their hype packet"). The first send is a press on
 * work.pickle.tours; the daily run (coach-packets) then sends it to anyone who booked since. Nobody gets it twice, and
 * the coach isn't sent their own. Test copies send to the coach's own guests in `orders` only, into the test outbox.
 */
export async function sendPacket(ctx: any, c0: Coach): Promise<{ ok: boolean; sent: number; no_email: number; error?: string }> {
  const c = (await getCoach(ctx, c0.token)) ?? c0;
  if (!isOn(c) || !isFeatured(c)) return { ok: false, sent: 0, no_email: 0, error: "This coach isn't at 24 seats." };
  let guests: { email: string; first: string }[] = [], none = 0;
  if (liveCodes()) {
    const b = autoCodesOn() ? await worker("/departure-guests", { depart: depStartIso(c.dep) }) : null;
    if (!b?.ok) { await problem(`coach packet ${c.code}: passenger list not read: ${String(b?.error ?? "no answer").slice(0, 200)}`); return { ok: false, sent: 0, no_email: 0, error: "The passenger list couldn't be read from WeTravel, so nothing was sent. Try again in a few minutes." }; }
    guests = b.guests; none = Number(b.no_email) || 0;
  } else guests = (await getTestGuests(ctx, c));
  const sent = c.packet?.sent ?? {}, todo: { key: string; email: string; first: string }[] = [], seen = new Set<string>();
  for (const g of guests) {
    const email = String(g.email ?? "").trim().toLowerCase();
    if (!validEmail(email) || email === c.email) continue;
    const key = await sha256Hex(email);
    if (sent[key] || seen.has(key)) continue;
    seen.add(key); todo.push({ key, email, first: String(g.first ?? "").slice(0, 40) });
  }
  const now = new Date().toISOString(), n = await sendBatch(ctx, todo.map((g) => packetEmail(c, g.email, g.first)));
  if (n !== todo.length) return { ok: false, sent: n, no_email: none, error: "Some packets didn't go out, and a problem alert went to the team. Nothing is marked sent." };
  // Read again before saving, so a booking counted while the emails went out isn't lost.
  const c1 = (await getCoach(ctx, c.token)) ?? c;
  c1.packet = { on_at: c1.packet?.on_at ?? now, sent: { ...(c1.packet?.sent ?? {}), ...Object.fromEntries(todo.map((g) => [g.key, now])) }, no_email: none };
  await putCoach(ctx, c1);
  return { ok: true, sent: n, no_email: none };
}
/** Test copies have no WeTravel: pretend passengers come from the bookings posted to /api/rally/booked. */
const getTestGuests = async (_ctx: any, c: Coach) => (c.orders ?? []).flatMap((o) => Array.from({ length: o.guests }, (_, i) => ({ email: `guest-${o.id}-${i + 1}@example.com`, first: "Guest" }))).filter((_, i) => i < 40);
