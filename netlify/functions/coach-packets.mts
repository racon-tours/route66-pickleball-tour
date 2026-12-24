import type { Config, Context } from "@netlify/functions";
import { useBase, isLive, depStartIso, SITE } from "../lib/rally.mts";
import { coachesOpen, listCoaches, isOn, isFeatured } from "../lib/coach.mts";
import { sendPacket } from "../lib/coach-code.mts";

/** Once a day: a featured coach's packet to anyone who booked the departure since the team first sent it. Does nothing
 *  for a coach whose packet hasn't been sent by hand yet, who dropped below 24 seats, or whose tour has left. */
export default async (_req: Request, ctx: Context) => {
  useBase(new Request(SITE), ctx);
  if (!isLive() || !coachesOpen(ctx)) return;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  for (const c of await listCoaches(ctx)) {
    if (!c.packet || !isOn(c) || !isFeatured(c) || depStartIso(c.dep) <= today) continue;
    const r = await sendPacket(ctx, c);
    console.log("coach packets", c.code, JSON.stringify({ ok: r.ok, sent: r.sent, no_email: r.no_email }));
  }
};

export const config: Config = { schedule: "0 15 * * *" };
