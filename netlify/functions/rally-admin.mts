import type { Context, Config } from "@netlify/functions";
import { useBase,
  store, getOrg, putOrg, emailKey, putJoin, listOrgs, listJoins, tally, groupOf, sha256Hex, randomToken, validEmail, bookByFrom,
  send, sendBatch, GROUP_MIN,
} from "../lib/rally.mts";
import { codeEmail, orgCodeSentEmail, orgConfirmedEmail, adminLinkEmail } from "../lib/rally-emails.mts";
import { adminSignInPage, adminPage, messagePage, htmlResponse, type AdminRow } from "../lib/rally-pages.mts";

/**
 * route66pickleballtour.com/rally-admin — the team's view of every rally, and where group codes are sent.
 * Sign-in is by emailed link, only for addresses in RALLY_ADMIN_EMAILS (default mike@pickle.tours), so no
 * password or key passes through anyone. The link works once, for 15 minutes; the session lasts 7 days.
 *
 *   GET  /rally-admin           list (or the sign-in form)
 *   POST /rally-admin/link      email a sign-in link
 *   GET  /rally-admin/in?t=…    a button that signs in (a button, so mail scanners that open links can't use it up)
 *   POST /rally-admin/in        sign in
 *   POST /rally-admin/act       send_code | confirm | close | hide_msg | show_msg | delete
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

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const st = store(ctx);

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

  const me = await session(req, ctx);
  if (!me) return htmlResponse(adminSignInPage(false), 200, { "X-Robots-Tag": "noindex" });
  const csrf = await csrfFor(me.sid);

  if (path === "/rally-admin/act" && req.method === "POST") {
    const f = await req.formData().catch(() => null);
    const g = (k: string, max = 60) => String(f?.get(k) ?? "").trim().slice(0, max);
    if (g("csrf") !== csrf) return redirect("/rally-admin?m=" + encodeURIComponent("That form had expired. Please try again."));
    const o = await getOrg(ctx, g("org"));
    if (!o) return redirect("/rally-admin?m=" + encodeURIComponent("Couldn't find that organizer."));
    const action = g("action"), dep = g("dep", 10);
    let flash = "";

    if (action === "hide_msg" || action === "show_msg") {
      o.message_hidden = action === "hide_msg";
      await putOrg(ctx, o);
      flash = `${o.first}'s note is ${o.message_hidden ? "hidden" : "showing"} on the rally page.`;
    } else if (action === "send_code") {
      const code = g("code", 40);
      const grp = groupOf(o, dep);
      if (!/^[A-Za-z0-9_-]{2,40}$/.test(code)) flash = "Codes are letters, numbers, dashes or underscores.";
      else if (grp.status !== "waiting_code" && grp.status !== "forming") flash = "The code already went out for that departure.";
      else {
        const now = new Date();
        o.groups[dep] = { ...grp, status: "on", code, on_at: now.toISOString(), book_by: bookByFrom(now), reached_at: grp.reached_at ?? now.toISOString() };
        await putOrg(ctx, o);
        const g2 = o.groups[dep];
        const joins = (await listJoins(ctx, o.token)).filter((j) => j.departures.includes(dep) && !j.code_sent?.[dep]);
        const n = await sendBatch(ctx, joins.map((j) => codeEmail(o, j, dep, code, g2.book_by!)));
        if (n === joins.length) {
          for (const j of joins) { j.code_sent = { ...(j.code_sent ?? {}), [dep]: g2.on_at! }; await putJoin(ctx, j); }
        }
        await send(ctx, orgCodeSentEmail(o, dep, n, g2.book_by!));
        flash = n === joins.length ? `Sent ${o.first}'s code for ${dep} to ${n} ${n === 1 ? "person" : "people"}.`
          : `Only ${n} of ${joins.length} emails went out for ${dep}. Check the Resend dashboard before trying again.`;
      }
    } else if (action === "confirm") {
      const grp = groupOf(o, dep);
      const deposits = Math.max(0, Math.min(99, parseInt(g("deposits", 3), 10) || 0));
      const seats = Math.max(0, Math.min(2, parseInt(g("seats", 1), 10) || 0));
      if (grp.status !== "on") flash = "Only a group whose code is out can be confirmed.";
      else if (deposits < GROUP_MIN) flash = `A group is confirmed at ${GROUP_MIN} deposits. You entered ${deposits}.`;
      else {
        o.groups[dep] = { ...grp, status: "confirmed", deposits, seats_awarded: seats, confirmed_at: new Date().toISOString() };
        await putOrg(ctx, o);
        await send(ctx, orgConfirmedEmail(o, dep, seats));
        flash = `${o.first}'s group for ${dep} is confirmed, and ${o.first} has been emailed.`;
      }
    } else if (action === "delete") {
      // Removes the organizer, their rally page address and every sign-up. Sends no email.
      const st2 = store(ctx);
      const { blobs } = await st2.list({ prefix: `join/${o.token}/` });
      for (const b of blobs) await st2.delete(b.key);
      if ((await st2.get(`slug/${o.slug}`)) === o.token) await st2.delete(`slug/${o.slug}`);
      const ek = await emailKey(o.email);
      if ((await st2.get(`orgmail/${ek}`)) === o.token) await st2.delete(`orgmail/${ek}`);
      await st2.delete(`org/${o.token}`);
      return redirect("/rally-admin?m=" + encodeURIComponent(`${o.first}'s rally and its ${blobs.length} sign-up${blobs.length === 1 ? "" : "s"} were deleted. No email was sent.`));
    } else if (action === "close") {
      const grp = groupOf(o, dep);
      o.groups[dep] = { ...grp, status: "closed", closed_at: new Date().toISOString() };
      await putOrg(ctx, o);
      flash = `${o.first}'s group for ${dep} is closed. No email was sent.`;
    }
    return redirect("/rally-admin?m=" + encodeURIComponent(flash || "Nothing changed."));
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
  return htmlResponse(adminPage(rows, csrf, seatsUsed, url.searchParams.get("m") ?? "", me.email), 200, { "X-Robots-Tag": "noindex" });
};

export const config: Config = { path: ["/rally-admin", "/rally-admin/:step"] };
