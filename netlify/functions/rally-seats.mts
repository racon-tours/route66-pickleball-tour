import type { Config, Context } from "@netlify/functions";
import { useBase, SITE } from "../lib/rally.mts";
import { dailySeatCheck } from "../lib/rally-seats.mts";

/** Daily rally seat check, 7:30 am Central in winter. Off unless RALLY_SEAT_CHECK is "dry" or "on"; see lib/rally-seats.mts. */
export default async (_req: Request, ctx: Context) => {
  useBase(new Request(SITE), ctx);
  await dailySeatCheck(ctx);
};

export const config: Config = { schedule: "30 13 * * *" };
