/** The coach's code in WeTravel, their approval, and the seat count the club-kit Worker sends back. */
import { depStartIso, send } from "./rally.mts";
import { leaderHookKey, autoCodesOn, rateCodesOn } from "./rally-code.mts";
import { type Coach, putCoach, getCoach, OFF_PP, liveCodes, tierOf } from "./coach.mts";
import { liveEmail, tierEmail } from "./coach-pages.mts";
import { problem } from "./problem.mts";

const TEAM = () => Netlify.env.get("CLUB_ALERT_TO") || "mike@pickle.tours";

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

export async function approveCoach(ctx: any, c: Coach): Promise<{ ok: boolean; code: string; error?: string }> {
  if (c.approved_at && c.code_live_at) return { ok: true, code: c.code };
  if (!(await makeCode(c))) return { ok: false, code: c.code, error: "The code couldn't be made, so nothing was switched on." };
  c.approved_at = c.code_live_at = new Date().toISOString();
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
