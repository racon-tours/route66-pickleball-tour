import type { Context, Config } from "@netlify/functions";
import { listClubs } from "../lib/clubs.mts";
import { waiting, forWork, workHas } from "../lib/club-card.mts";
import { fromWork } from "../lib/rally-work.mts";

/**
 * /api/work/clubs: new club sign-ups for work.pickle.tours (see ../lib/club-card.mts). Only the pdt-work Worker can call it
 * (X-Work-Key, see fromWork); anyone else gets a 404.
 *   GET                                       sign-ups it hasn't finished with
 *   POST {token, saved, trello_card_id?}      it has the club, and which Trello card is the club's
 */
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export default async (req: Request, ctx: Context) => {
  if (!(await fromWork(req))) return new Response("Not found", { status: 404 });
  if (req.method === "GET") return json({ clubs: (await listClubs(ctx)).filter(waiting).map(forWork) });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const ok = await workHas(ctx, String(b.token ?? ""), String(b.trello_card_id ?? ""));
  return json(ok ? { ok } : { error: "not found" }, ok ? 200 : 404);
};

export const config: Config = { path: "/api/work/clubs" };
