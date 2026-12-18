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
/** A request forwarded by work.pickle.tours, with who is signed in there. */
async function fromWork(req: Request): Promise<{ email: string; sid: string } | null> {
  const want = (Netlify.env.get("WORK_ADMIN_KEY_SHA256") || "").trim().toLowerCase();
  const key = (req.headers.get("x-work-key") || "").trim();
  const who = (req.headers.get("x-work-who") || "").trim();
  if (!/^[a-f0-9]{64}$/.test(want) || key.length < 32 || !/^(Mike|Trina)$/.test(who)) return null;
  const got = await sha256Hex(key);
  let d = 0;
  for (let i = 0; i < 64; i++) d |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return d === 0 ? { email: who, sid: `${got}:${who}` } : null;
}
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
    const action = g("action"), dep = depCode(g("dep", 10));
    let flash = "";

    const rate = isRateRally(o);
    if ((action === "confirm" || action === "close") && rate) {
      flash = "Rate rallies aren't confirmed or closed: they have no minimum. Use Release departure or Save count instead.";
    } else if (["issue_codes", "codes_made", "save_count", "release", "trued_up", "code_live"].includes(action) && !rate) {
      flash = "That's only for rate rallies.";
    } else if (["issue_codes", "codes_made", "release"].includes(action) && isCodeRally(o)) {
      flash = "A one-code rally has no personal codes and keeps its departure.";
    } else if (action === "code_live") {
      flash = await markRallyCodeLive(ctx, o);
    } else if (action === "issue_codes") {
      // Rate rallies: a code for everyone on the rally's date who has none (older rallies waiting for a group code, or
      // anyone a code didn't reach). Codes are worth the group discount right now.
      const grp = groupOf(o, dep);
      if (rallyDeparture(o) !== dep || !(grp.status === "waiting_code" || grp.status === "on")) flash = `${dep} isn't ${o.first}'s rally departure. Nothing was made.`;
      else {
        if (grp.status === "waiting_code") {
          o.groups[dep] = { ...grp, status: "on", on_at: new Date().toISOString(), book_by: `${depStartIso(dep)}T05:00:00.000Z` };
        }
        const r = await issuePersonCodes(ctx, o, dep);
        if (grp.status === "waiting_code") await putOrg(ctx, o);
        flash = `${o.first}'s rally on ${dep}: ${r.sent} code${r.sent === 1 ? "" : "s"} emailed${r.pending ? `, ${r.pending} waiting for the team to make in WeTravel (listed below and emailed to the team)` : ""}.`;
      }
    } else if (action === "codes_made") {
      const r = await sendMadeCodes(ctx, o);
      flash = r.total ? `${o.first}'s rally: ${r.sent} of ${r.total} waiting code${r.total === 1 ? "" : "s"} emailed.` : "No codes were waiting to be sent.";
    } else if (action === "save_count") {
      const grp = groupOf(o, dep);
      const deposits = Math.max(0, Math.min(99, parseInt(g("deposits", 3), 10) || 0));
      if (grp.status !== "on") flash = "Only a departure whose code is out has a count.";
      else if (grp.trued_up_at) flash = "The balance-date steps are already marked done, so the count is final. Nothing was changed.";
      else {
        o.groups[dep] = { ...grp, deposits };
        await putOrg(ctx, o);
        flash = `${o.first}'s rally: ${deposits} guest booking${deposits === 1 ? "" : "s"} counted, so the group discount is $${groupRate(deposits).toLocaleString("en-US")} per person.`;
        if (isCodeRally(o)) {
          const r = await syncRallyCode(ctx, o);
          flash += r === "live" ? ` ${o.rally_code!.code} now takes that off in WeTravel.` : r === "team" ? ` Change ${o.rally_code!.code} in WeTravel by hand (the team was emailed), then press Code is live.` : "";
        }
      }
    } else if (action === "release") {
      const grp = groupOf(o, dep);
      if (!(grp.status === "waiting_code" || grp.status === "on") || (grp.deposits ?? 0) > 0) flash = "Only a departure with no guest bookings counted can be released. Nothing was changed.";
      else {
        delete o.groups[dep];
        // Personal codes only work on their date, so they go too; list them to delete in WeTravel.
        const gone: string[] = [];
        if (o.my_code?.dep === dep) { gone.push(o.my_code.code); delete o.my_code; }
        await putOrg(ctx, o);
        // So a later code for this date reaches them again.
        for (const j of await listJoins(ctx, o.token)) {
          let ch = false;
          if (j.code_sent?.[dep]) { delete j.code_sent[dep]; ch = true; }
          if (j.my_code?.dep === dep) { gone.push(j.my_code.code); delete j.my_code; ch = true; }
          if (ch) await putJoin(ctx, j);
        }
        if (grp.code) gone.unshift(grp.code);
        flash = `${o.first}'s rally no longer has a departure and can pick a date again. No one was emailed.${gone.length ? ` Delete these codes in WeTravel by hand: ${gone.join(", ")}.` : ""}`;
      }
    } else if (action === "trued_up") {
      const grp = groupOf(o, dep);
      if (grp.status !== "on" || !balanceReached(dep)) flash = "The balance-date steps open on the balance date, for a departure that's on.";
      else if (grp.trued_up_at) flash = "Already marked done.";
      else {
        o.groups[dep] = { ...grp, final_rate: groupRate(grp.deposits ?? 0), trued_up_at: new Date().toISOString() };
        await putOrg(ctx, o);
        if (isCodeRally(o)) await syncRallyCode(ctx, o); // later bookers get the final discount with the code
        flash = `Marked done: ${o.first}'s final group discount is $${o.groups[dep].final_rate!.toLocaleString("en-US")} per person.`;
      }
    } else if (action === "hide_msg" || action === "show_msg") {
      o.message_hidden = action === "hide_msg";
      await putOrg(ctx, o);
      flash = `${o.first}'s note is ${o.message_hidden ? "hidden" : "showing"} on the rally page.`;
    } else if (action === "confirm") {
      const grp = groupOf(o, dep);
      const deposits = Math.max(0, Math.min(99, parseInt(g("deposits", 3), 10) || 0));
      const want = Math.max(0, Math.min(2, parseInt(g("seats", 1), 10) || 0));
      // Seats still free on this departure (two per departure, to the first groups to reach 12 deposits).
      let used = 0;
      for (const x of await listOrgs(ctx)) if (x.token !== o.token && x.groups[dep]?.status === "confirmed") used += x.groups[dep].seats_awarded ?? 0;
      const cap = Math.min(seatsEarned(deposits), Math.max(0, SEATS_PER_DEPARTURE - used));
      if (grp.status !== "on") flash = "Only a group whose code is out can be confirmed.";
      else if (deposits < GROUP_MIN) flash = `A group is confirmed at ${GROUP_MIN} deposits. You entered ${deposits}.`;
      else if (want > cap) flash = `${deposits} deposits earn ${seatsEarned(deposits)} free seat${seatsEarned(deposits) === 1 ? "" : "s"}, and ${Math.max(0, SEATS_PER_DEPARTURE - used)} of the ${SEATS_PER_DEPARTURE} on this departure ${SEATS_PER_DEPARTURE - used === 1 ? "is" : "are"} left, so you can award at most ${cap}. Nothing was changed.`;
      else {
        o.groups[dep] = { ...grp, status: "confirmed", deposits, seats_awarded: want, confirmed_at: new Date().toISOString() };
        const told = (await listJoins(ctx, o.token)).filter((j) => j.code_sent?.[dep]);
        const n = await sendBatch(ctx, told.map((j) => guestConfirmedEmail(o, j, dep, grp.book_by)));
        o.groups[dep].guests_told_confirmed = n;
        await putOrg(ctx, o);
        await send(ctx, orgConfirmedEmail(o, dep, want));
        flash = `${o.first}'s group for ${dep} is confirmed. ${o.first} and ${n} guest${n === 1 ? "" : "s"} who got the code have been emailed.`;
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
      if (g("notify", 5) === "yes") {
        const told = (await listJoins(ctx, o.token)).filter((j) => j.code_sent?.[dep]);
        // Booking Terms 6.7 (v1.5, Mike 16 Dec 2026): guests who paid a deposit get 3 days to say they're staying.
        const keepBy = new Date(Date.now() + 3 * 864e5).toISOString();
        const n = await sendBatch(ctx, told.map((j) => guestClosedEmail(o, j, dep, keepBy)));
        await send(ctx, orgClosedEmail(o, dep, n));
        flash = `${o.first}'s group for ${dep} is closed. ${o.first} and ${n} guest${n === 1 ? "" : "s"} were emailed. Guests who paid a deposit have until ${niceDate(keepBy)} to reply that they're staying. After that, refund the others by hand and release their seats in WeTravel.`;
      } else flash = `${o.first}'s group for ${dep} is closed. No email was sent.`;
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
  const page = htmlResponse(adminPage(rows, csrf, seatsUsed, url.searchParams.get("m") ?? "", me.email), 200, { "X-Robots-Tag": "noindex" });
  return work ? viaWork(page) : page;
};

export const config: Config = { path: ["/rally-admin", "/rally-admin/:step"] };
