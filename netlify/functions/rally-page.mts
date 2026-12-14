import type { Context, Config } from "@netlify/functions";
import QRCode from "qrcode";
import { useBase, orgBySlug, listJoins, tally, tagged, roommateCount, roommateOn } from "../lib/rally.mts";
import { rallyPage, organizerPage, flyerPage, messagePage, htmlResponse } from "../lib/rally-pages.mts";

/**
 * route66pickleballtour.com/rally/<slug>            the public rally page (noindex)
 * route66pickleballtour.com/rally/<slug>/flyer      printable flyer with a QR code to the rally page
 * route66pickleballtour.com/rally/<slug>/me?k=...   the organizer's own page with counts (needs their private key)
 */
const notFound = () => messagePage("We couldn't find that rally", 'Please check the link. Want to start your own? See <a href="/groups" style="color:#fff">Groups</a>.', 404);

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  const slug = String(ctx.params?.slug ?? "").toLowerCase();
  const view = String(ctx.params?.view ?? "");
  const o = await orgBySlug(ctx, slug);
  if (!o) return notFound();

  if (!view) return htmlResponse(rallyPage(o, roommateCount(await listJoins(ctx, o.token)), roommateOn(ctx)), 200, { "X-Robots-Tag": "noindex" });

  if (view === "flyer") {
    const svg = await QRCode.toString(tagged(o, "flyer"), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#2E2925", light: "#ffffff" } });
    return htmlResponse(flyerPage(o, svg), 200, { "X-Robots-Tag": "noindex" });
  }

  if (view === "me") {
    const k = new URL(req.url).searchParams.get("k") ?? "";
    if (k !== o.token) return notFound();
    const t = tally(await listJoins(ctx, o.token));
    return htmlResponse(organizerPage(o, t), 200, { "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" });
  }
  return notFound();
};

export const config: Config = { path: ["/rally/:slug", "/rally/:slug/:view"] };
