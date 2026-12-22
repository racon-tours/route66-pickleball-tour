import type { Config, Context } from "@netlify/functions";
import { useBase, SITE } from "../lib/rally.mts";
import { weeklyOn, isSendHour, sendWeekly } from "../lib/rally-weekly.mts";

/** Weekly rally updates, Tuesdays 7 am Central: 12:00 UTC in summer, 13:00 in winter, whichever is 7 am. See lib/rally-weekly.mts. */
export default async (_req: Request, ctx: Context) => {
  useBase(new Request(SITE), ctx);
  if (!weeklyOn() || !isSendHour()) return;
  console.log("rally weekly", JSON.stringify(await sendWeekly(ctx)));
};

export const config: Config = { schedule: "0 12,13 * * 2" };
