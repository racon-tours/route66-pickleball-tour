import type { Config, Context } from "@netlify/functions";
import { clubSync } from "../lib/club-sync.mts";
import { isProduction } from "../lib/clubs.mts";
import { problem } from "../lib/problem.mts";

/** Every 5 minutes: act on clubs whose Trello card was moved to Declined, and link new kits. See lib/club-sync.mts. */
export default async (_req: Request, ctx: Context) => {
  if (!isProduction(ctx)) return;
  const k = Netlify.env.get("TRELLO_KEY"), t = Netlify.env.get("TRELLO_TOKEN");
  if (!k || !t) return void (await problem("club-sync: TRELLO_KEY / TRELLO_TOKEN not set"));
  try {
    const r = await clubSync(ctx, k, t);
    console.log("club-sync", JSON.stringify(r));
  } catch (e) { await problem("club-sync failed", e); }
};

export const config: Config = { schedule: "*/5 * * * *" };
