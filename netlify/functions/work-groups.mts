import type { Context, Config } from "@netlify/functions";
import { useBase, listOrgs, listJoins, tally, roommateCount, orgDates, rallyDeparture, depStartIso, rallyUrl, sha256Hex, DEP, GROUP_MIN } from "../lib/rally.mts";

/**
 * GET /api/work/groups — every rally, summed up for the team dashboard at work.pickle.tours (Mike, 17 Dec 2026:
 * "add groups to the dashboard"). Read only. Answers only a request carrying `Authorization: Bearer <WORK_FEED_KEY>`;
 * with WORK_FEED_KEY unset (or shorter than 32 characters) the endpoint answers 404, as if it didn't exist.
 *
 * Sends counts, statuses and dates per rally plus the organizer's name, email and phone. It never sends friends'
 * names or emails, the organizer's private page key, or any group code (only whether one has gone out).
 */
const key = () => (Netlify.env.get("WORK_FEED_KEY") || "").trim();

async function keyOk(req: Request): Promise<boolean> {
  const k = key();
  if (k.length < 32) return false;
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!got) return false;
  const [a, b] = await Promise.all([sha256Hex(got), sha256Hex(k)]);
  return a === b;
}

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  if (req.method !== "GET" || !(await keyOk(req))) return new Response("Not found", { status: 404 });
  const rallies = [];
  for (const o of await listOrgs(ctx)) {
    const joins = await listJoins(ctx, o.token);
    const t = tally(joins);
    const groups = Object.fromEntries(Object.entries(o.groups).map(([d, g]) => [d, {
      status: g.status, reached_at: g.reached_at ?? "", on_at: g.on_at ?? "", book_by: g.book_by ?? "",
      code_out: !!g.code && (g.status === "on" || g.status === "confirmed"), short: !!g.short,
      deposits: g.deposits ?? null, seats_awarded: g.seats_awarded ?? null, confirmed_at: g.confirmed_at ?? "", closed_at: g.closed_at ?? "",
    }]));
    rallies.push({
      slug: o.slug, name: o.name, first: o.first, email: o.email, phone: o.phone,
      url: rallyUrl(o), started: o.created_at, updated: o.updated_at,
      organizer_dates: orgDates(o), departure: rallyDeparture(o),
      booked: o.booked ?? "", expects: o.size ?? "",
      signups: joins.length, people: joins.reduce((n, j) => n + j.party, 0), roommate_open: roommateCount(joins),
      last_signup: joins.reduce((m, j) => (j.created_at > m ? j.created_at : m), ""),
      by_departure: t, groups,
    });
  }
  const departures = Object.values(DEP).map((d) => ({ code: d.code, direction: d.dir, departs: depStartIso(d.code), route: d.route }));
  return Response.json({ at: new Date().toISOString(), group_min: GROUP_MIN, departures, rallies },
    { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
};

export const config: Config = { path: "/api/work/groups" };
