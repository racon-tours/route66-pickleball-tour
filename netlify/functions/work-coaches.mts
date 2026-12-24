import type { Context, Config } from "@netlify/functions";
import { useBase } from "../lib/rally.mts";
import { fromWork } from "../lib/rally-work.mts";
import { coachesOpen, coachBySlug } from "../lib/coach.mts";
import { coachRows, coachAct } from "../lib/coach-work.mts";

/**
 * /api/work/coaches: the Coaches pages on work.pickle.tours. Only the pdt-work Worker can call it (X-Work-Key, see
 * fromWork); anyone else gets a 404.
 *   GET                       every coach, as coachView() describes it, and whether the program is open
 *   POST {slug, action, ...}  one button press -> {ok, message}
 */
const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  const who = await fromWork(req);
  if (!who) return new Response("Not found", { status: 404 });
  const open = coachesOpen(ctx);
  if (req.method === "GET") return json({ open, coaches: await coachRows(ctx), at: new Date().toISOString() });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!open) return json({ ok: false, message: "The Coaches program isn't open yet." }, 409);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const c = await coachBySlug(ctx, String(b.slug ?? "").toLowerCase());
  if (!c) return json({ ok: false, message: "Couldn't find that coach." }, 404);
  const r = await coachAct(ctx, c, b, who.email);
  return json(r);
};

export const config: Config = { path: "/api/work/coaches" };
