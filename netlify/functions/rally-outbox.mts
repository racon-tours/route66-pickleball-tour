import type { Context, Config } from "@netlify/functions";
import { useBase, isLive, listOutbox } from "../lib/rally.mts";
import { outboxPage, messagePage, htmlResponse } from "../lib/rally-pages.mts";

/** route66pickleballtour.com/rally-outbox: on a test copy only, every email the rally system would have sent.
 *  On the live site this page does not exist. */
export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  if (isLive()) return messagePage("Page not found", "There's nothing here.", 404);
  return htmlResponse(outboxPage(await listOutbox(ctx)), 200, { "X-Robots-Tag": "noindex" });
};

export const config: Config = { path: "/rally-outbox" };
