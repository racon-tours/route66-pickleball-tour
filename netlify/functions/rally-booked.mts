import type { Context, Config } from "@netlify/functions";
import { useBase, listOrgs, putOrg, rallyDeparture, depStartIso, normCode, validCode, isCodeRally, groupRate } from "../lib/rally.mts";
import { hookKeyOk, syncRallyCode } from "../lib/rally-code.mts";
import { problem } from "../lib/problem.mts";
import { coachByCode, coachesOpen } from "../lib/coach.mts";
import { countCoach } from "../lib/coach-code.mts";

/**
 * POST /api/rally/booked — the club-kit Worker's count of a code rally's bookings (Mike, 18 Dec 2026: "yes" to the
 * Worker counting each rally's bookings and raising its code by itself).
 *   Authorization: Bearer <LEADER_HOOK_KEY>
 *   JSON { code, depart: "YYYY-MM-DD", orders: [{ id, email, guests }] }
 * `orders` is every WeTravel order on the rally's departure paid with the rally code, with its active travelers.
 * The organizer's own order counts its other travelers only (they earned the first step by starting the rally), so
 * an organizer who books as a couple adds one step. The count only ever goes up here: a lower count (a cancellation)
 * is reported to the team and left for them to settle by hand, because the discount already given isn't taken back.
 * A higher count is saved and the code is raised in WeTravel straight away (syncRallyCode calls the Worker back).
 * Once the team has marked the balance-date steps done the count is final and nothing changes.
 * Off (403) while LEADER_HOOK_KEY is unset.
 */
const json = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  if (req.method !== "POST") return json({ ok: false, error: "method not allowed" }, 405);
  if (!(await hookKeyOk(req))) return json({ ok: false, error: "forbidden" }, 403);
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const code = normCode(String(b?.code ?? ""));
  const depart = String(b?.depart ?? "").slice(0, 10);
  const raw = Array.isArray(b?.orders) ? (b!.orders as unknown[]).slice(0, 200) : null;
  if (!validCode(code) || !/^\d{4}-\d{2}-\d{2}$/.test(depart) || !raw) return json({ ok: false, error: "code, depart and orders are required" }, 400);

  // A coach's code (Coaches program): seats are counted, the discount never changes.
  const coach = coachesOpen(ctx) ? await coachByCode(ctx, code) : null;
  if (coach) {
    if (depStartIso(coach.dep) !== depart) return json({ ok: false, error: "that coach's group is on another departure" }, 409);
    const r = await countCoach(ctx, coach, raw.map((x) => {
      const v = (x ?? {}) as Record<string, unknown>;
      return { id: String(v.id ?? "").slice(0, 40), email: String(v.email ?? ""), guests: Math.max(0, Math.min(20, Math.floor(Number(v.guests) || 0))) };
    }).filter((x) => x.id));
    return json({ ok: true, count: r.count, rate: 500, code: "same" });
  }

  const o = (await listOrgs(ctx)).find((x) => isCodeRally(x) && x.rally_code?.code === code);
  if (!o) return json({ ok: false, error: "no code rally with that code" }, 404);
  const dep = rallyDeparture(o);
  if (!dep || depStartIso(dep) !== depart) return json({ ok: false, error: `this rally's departure is ${dep ? depStartIso(dep) : "not set"}` }, 409);
  const grp = o.groups[dep];
  if (grp.trued_up_at) return json({ ok: true, final: true, count: grp.deposits ?? 0 });

  const orgEmail = String(o.email || "").trim().toLowerCase();
  const orders = raw.map((x) => {
    const r = (x ?? {}) as Record<string, unknown>;
    const guests = Math.max(0, Math.min(20, Math.floor(Number(r.guests) || 0)));
    const organizer = !!orgEmail && String(r.email ?? "").trim().toLowerCase() === orgEmail;
    return { id: String(r.id ?? "").slice(0, 40), guests, ...(organizer ? { organizer: true } : {}) };
  }).filter((x) => x.id);
  const count = orders.reduce((n, x) => n + (x.organizer ? Math.max(0, x.guests - 1) : x.guests), 0);

  const before = grp.deposits ?? 0, lastAuto = grp.auto_count;
  o.groups[dep] = { ...grp, auto_count: count, auto_at: new Date().toISOString(), auto_orders: orders, ...(count > before ? { deposits: count } : {}) };
  await putOrg(ctx, o);
  if (count < before && count !== lastAuto) {
    await problem(`rally ${o.slug} ${code}: WeTravel now shows ${count} guest${count === 1 ? "" : "s"} booked with the code, the rally page counts ${before}. The discount wasn't lowered; check for a cancellation and correct the count by hand in /rally-admin if needed.`);
  }
  let synced = "same";
  if (count > before) synced = await syncRallyCode(ctx, o);
  return json({ ok: true, count, deposits: Math.max(count, before), rate: groupRate(Math.max(count, before)), code: synced });
};

export const config: Config = { path: "/api/rally/booked" };
