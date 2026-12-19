import type { Context, Config } from "@netlify/functions";
import { useBase,
  store, getOrg, putOrg, emailKey, putJoin, listOrgs, listJoins, tally, groupOf, sha256Hex, randomToken, validEmail, bookByFrom,
  send, sendBatch, GROUP_MIN, SEATS_PER_DEPARTURE, seatsEarned, depCode, niceDate, isLive,
  isRateRally, isCodeRally, rallyDeparture, groupRate, balanceReached, depStartIso,
} from "../lib/rally.mts";
import { issuePersonCodes, sendMadeCodes, syncRallyCode, markRallyCodeLive } from "../lib/rally-code.mts";
import { orgConfirmedEmail, adminLinkEmail, guestConfirmedEmail, guestClosedEmail, orgClosedEmail } from "../lib/rally-emails.mts";
import { adminSignInPage, adminPage, messagePage, htmlResponse, type AdminRow } from "../lib/rally-pages.mts";
import { fetchSeats, seatCheck } from "../lib/rally-seats.mts";
import { fromWork, rallyAct } from "../lib/rally-work.mts";

/**
 * Rally admin: the team's view of every rally, and where group codes are sent.
 * On the live site it's reached only through work.pickle.tours/rally-admin (Mike, 18 Dec 2026: "our backend admin
 * should all be accessible from work.pickle.tours, never route66pickleballtour.com"). The pdt-work Worker signs the
 * person in (texted link, Mike or Trina) and forwards each request here with X-Work-Key, whose SHA-256 must match
 * WORK_ADMIN_KEY_SHA256, and X-Work-Who. Any other request for /rally-admin on the live site is sent to
 * work.pickle.tours. Test copies keep the emailed sign-in link below (RALLY_ADMIN_EMAILS), so testing still works.
 *
 *   GET  /rally-admin           list (or the sign-in form)
 *   POST /rally-admin/link      email a sign-in link
 *   GET  /rally-admin/in?t=…    a button that signs in (a button, so mail scanners that open links can't use it up)
 *   POST /rally-admin/in        sign in
 *   POST /rally-admin/act       confirm | close | hide_msg | show_msg | delete
 *                               rate rallies only: send_code | save_count | release | trued_up
 *   POST /rally-admin/seats     the daily seat check by hand: report only on the live site, acts on a test copy
 * 12-guest rallies' codes are never typed here: each rally's code is made on the Group Organizers sheet when the rally
 * starts, and the club-kit Worker sends it in (POST /api/rally/code) when a departure reaches 12. Rate rallies' $100
 * codes are typed here (send_code) until RALLY_RATE_CODES=on lets the Worker make them.
 *   GET  /rally-admin/out       sign out
 */
const COOKIE = "rally_admin";
const allowed = () => (Netlify.env.get("RALLY_ADMIN_EMAILS") || "mike@pickle.tours")
  .split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
const redirect = (to: string, headers: Record<string, string> = {}) => new Response(null, { status: 303, headers: { Location: to, "Cache-Control": "no-store", ...headers } });

function cookie(req: Request, name: string) {
  const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${name}=([a-f0-9]{48})`));
  return m ? m[1] : "";
}

async function session(req: Request, ctx: Context): Promise<{ email: string; sid: string } | null> {
  const sid = cookie(req, COOKIE);
  if (!sid) return null;
  const rec = (await store(ctx).get(`admin-sess/${await sha256Hex(sid)}`, { type: "json" })) as { email: string; exp: number } | null;
  if (!rec || rec.exp < Date.now() || !allowed().includes(rec.email)) return null;
  return { email: rec.email, sid };
}

const csrfFor = async (sid: string) => (await sha256Hex(`${sid}:csrf`)).slice(0, 32);

export const WORK_ADMIN = "https://work.pickle.tours/rally-admin";
/** On work.pickle.tours the page's own images come from this site, and Sign out is the dashboard's. */
async function viaWork(res: Response): Promise<Response> {
  const body = (await res.text())
    .replaceAll('="/assets/', '="https://route66pickleballtour.com/assets/')
    .replace('href="/rally-admin/out">Sign out</a>', 'href="/">Work dashboard</a> · <a style="color:#fff" href="/logout">Sign out</a>');
  return new Response(body, { status: res.status, headers: res.headers });
}

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const st = store(ctx);
  const work = await fromWork(req);
  // Live site: only through work.pickle.tours.
  if (isLive() && !work) return redirect(WORK_ADMIN);
  if (work) {
    if (path === "/rally-admin/link" || path === "/rally-admin/in") return redirect("/rally-admin");
    if (path === "/rally-admin/out") return redirect("/logout");
  }

  if (path === "/rally-admin/link" && req.method === "POST") {
    const f = await req.formData().catch(() => null);
    const email = String(f?.get("email") ?? "").trim().toLowerCase().slice(0, 200);
    if (validEmail(email) && allowed().includes(email)) {
      const t = randomToken(24);
      await st.setJSON(`admin-link/${await sha256Hex(t)}`, { email, exp: Date.now() + 15 * 60000 });
      await send(ctx, adminLinkEmail(email, `${url.origin}/rally-admin/in?t=${t}`));
    }
    return htmlResponse(adminSignInPage(true));
  }

  if (path === "/rally-admin/in") {
    const t = req.method === "POST" ? String((await req.formData().catch(() => null))?.get("t") ?? "") : url.searchParams.get("t") ?? "";
    if (!/^[a-f0-9]{48}$/.test(t)) return messagePage("That link didn't work", 'Please <a href="/rally-admin" style="color:#fff">ask for a new one</a>.', 400);
    if (req.method !== "POST") {
      return messagePage("Sign in to rally admin", `<form method="POST" action="/rally-admin/in"><input type="hidden" name="t" value="${t}"><button class="cta" type="submit">Sign in</button></form>`);
    }
    const k = `admin-link/${await sha256Hex(t)}`;
    const rec = (await st.get(k, { type: "json" })) as { email: string; exp: number } | null;
    await st.delete(k);
    if (!rec || rec.exp < Date.now() || !allowed().includes(rec.email)) {
      return messagePage("That link has run out", 'Links work once, for 15 minutes. Please <a href="/rally-admin" style="color:#fff">ask for a new one</a>.', 400);
    }
    const sid = randomToken(24);
    await st.setJSON(`admin-sess/${await sha256Hex(sid)}`, { email: rec.email, exp: Date.now() + 7 * 86400000 });
    return redirect("/rally-admin", { "Set-Cookie": `${COOKIE}=${sid}; Path=/rally-admin; HttpOnly; Secure; SameSite=Lax; Max-Age=604800` });
  }

  if (path === "/rally-admin/out") {
    const sid = cookie(req, COOKIE);
    if (sid) await st.delete(`admin-sess/${await sha256Hex(sid)}`);
    return redirect("/rally-admin", { "Set-Cookie": `${COOKIE}=; Path=/rally-admin; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  }

  const me = work ?? (await session(req, ctx));
  if (!me) return htmlResponse(adminSignInPage(false), 200, { "X-Robots-Tag": "noindex" });
  const csrf = await csrfFor(me.sid);

  if (path === "/rally-admin/seats" && req.method === "POST") {
    const f = await req.formData().catch(() => null);
    if (String(f?.get("csrf") ?? "") !== csrf) return redirect("/rally-admin?m=" + encodeURIComponent("That form had expired. Please try again."));
    let seats: Record<string, number> | null;
    if (isLive()) seats = await fetchSeats();
    else {
      seats = {};
      for (const [, k, v] of String(f?.get("seats") ?? "").slice(0, 400).matchAll(/([A-Za-z0-9]+)\s*=\s*(\d{1,4})/g)) { const d = depCode(k); if (d) seats[d] = Number(v); }
    }
    if (!seats) return redirect("/rally-admin?m=" + encodeURIComponent("Couldn't read seats from WeTravel just now. A problem alert went to the team."));
    const lines = await seatCheck(ctx, seats, !isLive());
    const m = lines.length ? lines.join(" | ") : `No rally is short of seats${isLive() ? ` (${Object.keys(seats).length} departures checked)` : ""}.`;
    return redirect("/rally-admin?m=" + encodeURIComponent(m.slice(0, 1500)));
  }

  if (path === "/rally-admin/act" && req.method === "POST") {
    const f = await req.formData().catch(() => null);
    const g = (k: string, max = 60) => String(f?.get(k) ?? "").trim().slice(0, max);
    if (g("csrf") !== csrf) return redirect("/rally-admin?m=" + encodeURIComponent("That form had expired. Please try again."));
    const o = await getOrg(ctx, g("org"));
    if (!o) return redirect("/rally-admin?m=" + encodeURIComponent("Couldn't find that organizer."));
    const flash = await rallyAct(ctx, o, g);
    return redirect("/rally-admin?m=" + encodeURIComponent(flash));
  }

  if (path !== "/rally-admin") return redirect("/rally-admin");
  const orgs = await listOrgs(ctx);
  const rows: AdminRow[] = [];
  const seatsUsed: Record<string, number> = {};
  for (const o of orgs) {
    const joins = await listJoins(ctx, o.token);
    rows.push({ o, joins, t: tally(joins) });
    for (const [d, g] of Object.entries(o.groups)) if (g.status === "confirmed") seatsUsed[d] = (seatsUsed[d] ?? 0) + (g.seats_awarded ?? 0);
  }
  const page = htmlResponse(adminPage(rows, csrf, seatsUsed, url.searchParams.get("m") ?? "", me.email), 200, { "X-Robots-Tag": "noindex" });
  return work ? viaWork(page) : page;
};

export const config: Config = { path: ["/rally-admin", "/rally-admin/:step"] };
