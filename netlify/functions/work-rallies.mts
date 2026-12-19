import type { Context, Config } from "@netlify/functions";
import { useBase, isLive, orgBySlug, depCode } from "../lib/rally.mts";
import { fromWork, rallyRows, rallyAct } from "../lib/rally-work.mts";
import { fetchSeats, seatCheck } from "../lib/rally-seats.mts";

/**
 * /api/work/rallies: the Rallies tab on work.pickle.tours (Mike, 18 Dec 2026). Only the pdt-work Worker can call it
 * (X-Work-Key, see fromWork); anyone else gets a 404.
 *   GET                                   every rally, as rallyView() describes it
 *   POST {slug, action, dep?, deposits?, seats?, notify?}  one button press -> {ok, message}
 *   POST {action: "seats"}                the daily seat check by hand: shows what it would do, changes nothing
 */
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  const who = await fromWork(req);
  if (!who) return new Response("Not found", { status: 404 });
  if (req.method === "GET") return json({ rallies: await rallyRows(ctx), at: new Date().toISOString() });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(b.action ?? "");
  if (action === "seats") {
    const seats = isLive() ? await fetchSeats() : {};
    if (!seats) return json({ ok: false, message: "Couldn't read seats from WeTravel just now. A problem alert went to the team." });
    const lines = await seatCheck(ctx, seats, false);
    return json({ ok: true, message: lines.length ? lines.join(" | ") : `No rally is short of seats (${Object.keys(seats).length} departures checked).` });
  }
  const o = await orgBySlug(ctx, String(b.slug ?? "").slice(0, 40));
  if (!o) return json({ ok: false, message: "Couldn't find that rally." }, 404);
  const fields: Record<string, string> = { action, dep: depCode(String(b.dep ?? "").slice(0, 10)) || "",
    deposits: String(b.deposits ?? ""), seats: String(b.seats ?? ""), notify: b.notify ? "yes" : "" };
  const message = await rallyAct(ctx, o, (k, max = 60) => String(fields[k] ?? "").trim().slice(0, max));
  return json({ ok: true, message });
};

export const config: Config = { path: "/api/work/rallies" };
