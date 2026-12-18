import type { Context, Config } from "@netlify/functions";
import { useBase, orgBySlug, groupOf, rallyDeparture, isDep, depCode, normCode, validCode, isCodeRally } from "../lib/rally.mts";
import { hookKeyOk, sendGroupCode } from "../lib/rally-code.mts";
import { problem } from "../lib/problem.mts";

/**
 * POST /api/rally/code — the club-kit Worker hands back the group code it made in Tour Amigo.
 *   Authorization: Bearer <LEADER_HOOK_KEY>     JSON { slug, departure, code }
 * The group is on, everyone who picked the departure gets the code and 3 business days to book (a rate rally: until
 * the departure, with the rate-rally wording), and the organizer is told. Rate rallies' codes can also be sent by hand
 * from Send on the rally admin page. A repeat with the same code is answered { ok, already } so the
 * Worker can retry safely. Off (403) while LEADER_HOOK_KEY is unset.
 */
const json = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  if (req.method !== "POST") return json({ ok: false, error: "method not allowed" }, 405);
  if (!(await hookKeyOk(req))) return json({ ok: false, error: "forbidden" }, 403);
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const slug = String(b?.slug ?? "").trim().toLowerCase().slice(0, 60);
  const dep = depCode(String(b?.departure ?? "").slice(0, 10));
  const code = normCode(String(b?.code ?? ""));
  if (!slug || !isDep(dep) || !validCode(code)) return json({ ok: false, error: "slug, departure and a 6-20 character code are required" }, 400);

  const o = await orgBySlug(ctx, slug);
  if (!o) return json({ ok: false, error: "no rally with that slug" }, 404);
  if (isCodeRally(o)) return json({ ok: false, error: "one-code rally: its code is kept by /rally-code, not sent per group" }, 409);
  const g = groupOf(o, dep);
  if ((g.status === "on" || g.status === "confirmed") && g.code === code) return json({ ok: true, already: true });
  if (g.status !== "waiting_code" && g.status !== "forming") return json({ ok: false, error: `group is ${g.status}` }, 409);
  const held = rallyDeparture(o);
  if (held && held !== dep) return json({ ok: false, error: `this rally travels on ${held}; a rally has one departure only` }, 409);

  const r = await sendGroupCode(ctx, o, dep, code);
  if (r.sent !== r.total) await problem(`rally code ${slug} ${dep}: only ${r.sent} of ${r.total} code emails went out`);
  return json({ ok: true, sent: r.sent, total: r.total });
};

export const config: Config = { path: "/api/rally/code" };
