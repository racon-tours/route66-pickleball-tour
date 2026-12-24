import type { Context, Config } from "@netlify/functions";
import QRCode from "qrcode";
import { useBase, clientIp, send } from "../lib/rally.mts";
import { htmlResponse, messagePage } from "../lib/rally-pages.mts";
import { coachesOpen, coachBySlug, coachStore, putCoach, coachUrl, coachKitUrl, isOn, isFeatured, TERMS_VERSION, type Coach } from "../lib/coach.mts";
import { coachPage, kitPage, coachFlyer, packetPage, agreementPage, signedEmail } from "../lib/coach-pages.mts";
import { approveCoach } from "../lib/coach-code.mts";

/**
 * /coach/<slug>                  the public page (on once the coach is approved; the coach sees it early with ?k=)
 * /coach/<slug>/photo            their photo
 * /coach/<slug>/kit?k=           the coach's own page: seats, what they've earned, the "join me" kit
 * /coach/<slug>/flyer?k=         letter-size flyer with a QR code
 * /coach/<slug>/packet           the featured-coach packet: open to passengers once the team has sent it, before that with ?k=
 * /coach/<slug>/agreement?k=     the contract, e-signed before any free seat
 * POST /coach/<slug>/approve     test copies only, with ?k= (the team approves on work.pickle.tours, /api/work/coaches)
 */
const gone = () => messagePage("We couldn't find that page", "Please check the link, or call or text 1-888-774-DINK.", 404);
const NOINDEX = { "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  if (!coachesOpen(ctx)) return gone();
  const c = await coachBySlug(ctx, String(ctx.params?.slug ?? "").toLowerCase());
  if (!c) return gone();
  const view = String(ctx.params?.view ?? ""), mine = new URL(req.url).searchParams.get("k") === c.token;
  const test = ctx?.deploy?.context !== "production";

  if (view === "approve" && req.method === "POST") {
    if (!test || !mine) return new Response("Forbidden", { status: 403 });
    return Response.json(await approveCoach(ctx, c));
  }
  if (view === "agreement" && req.method === "POST") {
    if (!mine) return gone();
    const f = await req.formData().catch(() => null);
    const typed = String(f?.get("signature") ?? "").replace(/[<>]/g, "").trim().slice(0, 120);
    const same = (x: string) => x.toLowerCase().replace(/[^\p{L}]/gu, "");
    if (!c.contract) {
      if (f?.get("agree") !== "yes" || !typed || same(typed) !== same(c.name))
        return htmlResponse(agreementPage(c, `Please tick the box and type your name as ${c.name}.`), 400, NOINDEX);
      c.contract = { version: TERMS_VERSION, name: typed, at: new Date().toISOString(), ip: clientIp(req), ua: (req.headers.get("user-agent") ?? "").slice(0, 300) };
      await putCoach(ctx, c);
      await send(ctx, signedEmail(c, c.email));
      await send(ctx, signedEmail(c, Netlify.env.get("CLUB_ALERT_TO") || "mike@pickle.tours"));
    }
    return new Response(null, { status: 303, headers: { Location: coachKitUrl(c), "Cache-Control": "no-store" } });
  }
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });

  const open = isOn(c) || mine;
  if (!open) return gone();
  if (!view) return htmlResponse(coachPage(c), 200, NOINDEX);
  if (view === "photo") {
    const b = c.photo ? await coachStore(ctx).get(`photo/${c.token}`, { type: "arrayBuffer" }) : null;
    return b ? new Response(b, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" } }) : gone();
  }
  if (view === "packet" && (mine || (c.packet && isFeatured(c)))) return htmlResponse(packetPage(c, mine), 200, NOINDEX);
  if (!mine) return gone();
  const qr = (via: string, dark = "#2E2925") => QRCode.toString(`${coachUrl(c as Coach)}?via=${via}`, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark, light: "#ffffff" } });
  if (view === "kit") return htmlResponse(kitPage(c), 200, NOINDEX);
  if (view === "flyer") return htmlResponse(coachFlyer(c, await qr("flyer")), 200, NOINDEX);
  if (view === "agreement") return htmlResponse(agreementPage(c), 200, NOINDEX);
  return gone();
};

export const config: Config = { path: ["/coach/:slug", "/coach/:slug/:view"] };
