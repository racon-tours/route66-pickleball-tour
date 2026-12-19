import type { Context, Config } from "@netlify/functions";
import { roommateOn, useBase,
  Join, GROUP_MIN, store, orgBySlug, putOrg, putJoin, listJoins, tally, groupOf, rallyDeparture, joinableDates, emailKey, validEmail, firstName,
  depCode, normJoin, turnstileOk, send, NOTIFY_TO, bookingOpen, isRateRally, depShort, isCodeRally,
} from "../lib/rally.mts";
import { friendEmail, orgCountEmail, orgReachedEmail, teamReachedEmail, codeEmail } from "../lib/rally-emails.mts";
import { requestGroupCode, lockRateDeparture, issuePersonCodes } from "../lib/rally-code.mts";
import { addToBookByReminder, addToJoinSeries, removeFromJoinSeries } from "../lib/rally-ml.mts";
import { trap, ok } from "../lib/problem.mts";

/**
 * POST /api/rally/join — "Count me in" on a rally page.
 * Saves the friend (the same email again updates their dates), emails them a confirmation, emails the organizer a
 * running count. When a departure first reaches 12 guests it waits for the group code: the organizer and the team
 * are told. With automatic codes on, the club-kit Worker is asked to make the code in Tour Amigo and hands it back
 * to /api/rally/code; otherwise (or if that fails) the team sends the code from /rally-admin. Anyone who picks a departure whose code already went
 * out (and whose 3 business days aren't up) gets the code right away.
 *
 * Rate rallies (lib/rally.mts) never wait for 12. Instead the rally page's "Book this date" buttons send this same form
 * with `book=<departure>`: the first such press locks the rally to that date (lockRateDeparture). A book press needs
 * only the email and the spam check when the email is already signed up on this rally or is the organizer's; a new
 * email signs up in the same step and needs the usual name, who's coming and the opt-in box. The booked date is added
 * to the sign-up's dates. Once a rate rally has its departure, each sign-up on it gets a code of their own
 * (issuePersonCodes) to go ahead and book with.
 */
const json = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export default async (req: Request, ctx: Context) => {
  useBase(req, ctx);
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await req.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "That didn't go through. Please try again." }, 400);
  const s = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);
  if (s("bot-field")) { trap("rally-join"); return json({ ok: true }); }

  const o = await orgBySlug(ctx, s("slug", 60).toLowerCase());
  if (!o) return json({ ok: false, error: "We couldn't find this rally. Please check the link." }, 404);
  if (isCodeRally(o)) return json({ ok: false, error: "This rally has one code for everyone, so there's nothing to sign up for. Book with the rally code on this page and you're in." }, 400);

  const name = s("name", 120).replace(/[<>]/g, ""), email = s("email").toLowerCase();
  const party = s("party", 2) === "2" ? 2 : s("party", 2) === "1" ? 1 : 0;
  const allowed = new Set(joinableDates(o));
  const deps: string[] = [...new Set<string>(form.getAll("departures").map((x) => depCode(x)).filter(Boolean))].filter((d) => allowed.has(d));

  // "Book this date" (rate rallies only).
  const book = depCode(s("book", 10));
  if (s("book", 10) && (!book || !isRateRally(o))) return json({ ok: false, error: "Booking from this page isn't open for this rally." }, 400);
  const key = validEmail(email) ? `join/${o.token}/${await emailKey(email)}` : "";
  const prev = key ? normJoin((await store(ctx).get(key, { type: "json" })) as Join | null) : null;
  const isOrg = !!email && email === o.email.trim().toLowerCase();
  if (book) {
    if (!validEmail(email)) return json({ ok: false, error: "Please add the email you signed up with." }, 400);
    const held = rallyDeparture(o);
    if (held && held !== book) return json({ ok: false, error: `${o.first}'s rally now travels on ${depShort(held)}. Please reload the page.` }, 409);
    if (!allowed.has(book)) return json({ ok: false, error: "That date isn't open on this rally. Please reload the page." }, 400);
    if (!prev && !isOrg) {
      if (!name || !party) return json({ ok: false, signup: true, error: "We don't have that email on this rally yet. Add your name and who's coming, tick the box below, and press Book again." }, 400);
      if (s("optin", 5) !== "yes") return json({ ok: false, signup: true, error: "Please tick the box agreeing that we may email you about the group, then press Book again." }, 400);
    }
    if (!(await turnstileOk(req, s("cf-turnstile-response", 2048)))) return json({ ok: false, error: "The spam check didn't pass. Please try again." }, 400);
  } else {
    if (!name || !validEmail(email) || !party) return json({ ok: false, error: "Please add your name, a valid email and who's coming." }, 400);
    if (!deps.length) return json({ ok: false, error: "Please tick at least one departure you could make." }, 400);
    if (s("optin", 5) !== "yes") return json({ ok: false, error: "Please tick the box agreeing that we may email you about the group." }, 400);
    if (!(await turnstileOk(req, s("cf-turnstile-response", 2048)))) return json({ ok: false, error: "The spam check didn't pass. Please try again." }, 400);
  }

  const now = new Date().toISOString();
  // The organizer pressing Book on their own page isn't a sign-up: lock the date and stop (they get the code in
  // their own email when it goes out).
  if (book && isOrg && !prev) {
    const r = await lockRateDeparture(ctx, o, book, email);
    return json({ ok: true, booked: r.dep, locked: r.locked });
  }

  let j: Join;
  let changed = true;
  if (book && prev) {
    // Already signed up: keep everything as it was and add the booked date.
    changed = !prev.departures.includes(book);
    j = { ...prev, departures: changed ? [...prev.departures, book] : prev.departures, updated_at: now };
  } else {
    j = {
      org: o.token, name, first: firstName(name), email, party: party as 1 | 2,
      roommate: party === 1 && roommateOn(ctx) && s("roommate", 5) === "yes" ? true : undefined,
      departures: book ? [...new Set([...deps, book])] : deps,
      optin_at: now,
      via: prev?.via ?? (s("via", 40).replace(/[^a-z0-9-]/gi, "") || undefined),
      code_sent: prev?.code_sent ?? {}, created_at: prev?.created_at ?? now, updated_at: now,
    };
  }
  j.code_sent = j.code_sent ?? {};
  await putJoin(ctx, j);

  const lock = book ? await lockRateDeparture(ctx, o, book, email) : null;
  // The lock may have given this sign-up its code: read it back so nothing below writes over it.
  if (lock?.locked) j = normJoin((await store(ctx).get(`join/${o.token}/${await emailKey(j.email)}`, { type: "json" })) as Join | null) ?? j;
  // Rate rallies: once the rally has its departure, everyone on it gets a code of their own (the lock above already
  // gave one to everyone who had picked the date, this sign-up included).
  const heldNow = isRateRally(o) ? rallyDeparture(o) : "";
  if (heldNow && j.departures.includes(heldNow) && !j.my_code) await issuePersonCodes(ctx, o, heldNow, j);

  const joins = await listJoins(ctx, o.token);
  if (!joins.some((x) => x.email === j.email)) joins.push(j); // in case the list lags the write
  const t = tally(joins);

  // One departure per rally: only while the rally has none yet, and only one departure, the one with the most
  // people (the earlier date on a tie: departure numbers run in date order). Rate rallies never wait for 12: their
  // departure is the first date anyone books.
  const reached: string[] = [];
  if (!isRateRally(o) && !rallyDeparture(o)) {
    const ready = j.departures.filter((d) => groupOf(o, d).status === "forming" && (t[d] ?? 0) >= GROUP_MIN)
      .sort((a, b) => (t[b] ?? 0) - (t[a] ?? 0) || a.localeCompare(b));
    if (ready.length) {
      const d = ready[0];
      o.groups[d] = { ...groupOf(o, d), status: "waiting_code", reached_at: now };
      reached.push(d);
      await putOrg(ctx, o);
    }
  }

  // Departures whose code is already out and still open (on or confirmed): send it now, in its own email.
  let joinChanged = false;
  const open: string[] = [];
  for (const d of j.departures) {
    const g = groupOf(o, d);
    if (!bookingOpen(g)) continue;
    open.push(d);
    if (!j.code_sent?.[d] && (await send(ctx, codeEmail(o, j, d, g.code!, g.book_by!)))) {
      j.code_sent![d] = now; joinChanged = true;
      if (!isRateRally(o)) await addToBookByReminder(o, j, d, g.code!, g.book_by!);
    }
  }
  if (joinChanged) await putJoin(ctx, j);
  // Join series (MailerLite, off unless RALLY_ML_SERIES=on): a new sign-up with no code yet goes in; anyone with a code
  // comes out (sendGroupCode and issuePersonCodes also take people out when their code goes).
  if (Object.keys(j.code_sent ?? {}).length || j.my_code?.sent_at) await removeFromJoinSeries(o, j.email);
  else if (!prev) await addToJoinSeries(o, j);

  const waiting = j.departures.filter((d) => groupOf(o, d).status === "waiting_code");
  if (heldNow && j.my_code) (j.my_code.sent_at ? open : waiting).push(heldNow);
  // A book press from someone already signed up whose dates didn't change only needs the lock (and the organizer's
  // email about it), not another confirmation and count.
  if (!book || !prev || changed) {
    await send(ctx, friendEmail(o, j, waiting, open));
    await send(ctx, orgCountEmail(o, j, t, !prev));
  }
  for (const d of reached) {
    const auto = await requestGroupCode(o, d); // makes the code in Tour Amigo when automatic codes are on
    await send(ctx, orgReachedEmail(o, d, t[d]));
    await send(ctx, { ...teamReachedEmail(o, d, t[d], auto), to: NOTIFY_TO() });
  }
  return json({ ok: true, updated: !!prev, ...(lock ? { booked: lock.dep, locked: lock.locked } : {}) });
};

export const config: Config = { path: "/api/rally/join" };
