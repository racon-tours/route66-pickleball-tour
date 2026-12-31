import type { Config, Context } from "@netlify/functions";
import { webinarFollowup } from "../lib/webinar-followup.mts";

/** Hourly: starts the follow-up email for people registered for an info session that has ended. Off unless WEBINAR_FOLLOWUP = "on". */
export default async (_req: Request, context: Context) => {
  await webinarFollowup(Date.now(), context.deploy?.context === "production");
};

export const config: Config = { schedule: "25 * * * *" };
