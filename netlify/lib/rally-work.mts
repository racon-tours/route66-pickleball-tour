/**
 * Rally admin for work.pickle.tours (Mike, 18 Dec 2026: "our backend admin should all be accessible from
 * work.pickle.tours, never route66pickleballtour.com"; "the backend styling should be pdt, not r66").
 * The work dashboard draws the Rallies tab itself from rallyView() and sends button presses to rallyAct(), both through
 * /api/work/rallies with the shared key (fromWork). rallyAct() is also what the test copies' /rally-admin page uses.
 */
import {
  type Organizer, type Join, type GroupState,
  store, getOrg, putOrg, emailKey, putJoin, listOrgs, listJoins, groupOf, sha256Hex,
  send, sendBatch, GROUP_MIN, SEATS_PER_DEPARTURE, seatsEarned, depCode, niceDate, tally, orgDates,
  isRateRally, isCodeRally, rallyDeparture, groupRate, balanceReached, balanceDateIso, balanceDateText, depStartIso, depShort,
  rallyUrl, flyerUrl, RATE_STEP, RATE_CAP, LAUNCH_OFF, groupSavings,
} from "./rally.mts";
import { weeklyOn, weeklyList, weeklyForget } from "./rally-weekly.mts";
import { issuePersonCodes, sendMadeCodes, syncRallyCode, markRallyCodeLive, rateCodesOn } from "./rally-code.mts";
import { orgConfirmedEmail, guestConfirmedEmail, guestClosedEmail, orgClosedEmail } from "./rally-emails.mts";

/** A request forwarded by work.pickle.tours, with who is signed in there: X-Work-Key, whose SHA-256 must match
 *  WORK_ADMIN_KEY_SHA256 (the key itself lives only in the pdt-work Worker's database), and X-Work-Who. */
export async function fromWork(req: Request): Promise<{ email: string; sid: string } | null> {
  const want = (Netlify.env.get("WORK_ADMIN_KEY_SHA256") || "").trim().toLowerCase();
  const key = (req.headers.get("x-work-key") || "").trim();
  const who = (req.headers.get("x-work-who") || "").trim();
  if (!/^[a-f0-9]{64}$/.test(want) || key.length < 32 || !/^(Mike|Trina)$/.test(who)) return null;
  const got = await sha256Hex(key);
  let d = 0;
  for (let i = 0; i < 64; i++) d |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return d === 0 ? { email: who, sid: `${got}:${who}` } : null;
}

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

export type WInput = { name: string; label: string; type: "number" | "select" | "checkbox"; value?: number | boolean; options?: number[] };
export type WAction = { action: string; label: string; dep?: string; inputs?: WInput[]; note?: string; confirm?: string; quiet?: boolean; danger?: boolean };
export type WStep = { label: string; state: "done" | "now" | "todo"; detail?: string };

/** One rally as the work dashboard shows it: where it stands, the one thing to do next, and the buttons for it. */
export function rallyView(o: Organizer, joins: Join[], seatsUsed: Record<string, number>, weekly = 0) {
  const kind = isCodeRally(o) ? "code" : isRateRally(o) ? "rate" : "group12";
  const t = tally(joins);
  const held = rallyDeparture(o);
  const dep = held || orgDates(o)[0] || "";
  const g: GroupState = dep ? groupOf(o, dep) : { status: "forming" };
  const n = g.deposits ?? 0;
  const rate = g.final_rate ?? groupRate(n);
  const past = dep ? balanceReached(dep) : false;
  const steps: WStep[] = [{ label: "Rally started", state: "done", detail: niceDate(o.created_at) }];
  const actions: WAction[] = [];
  const details: string[] = [];
  let stage = "", next = "", code = "", discount = 0, booked: number | null = null;

  if (kind === "code") {
    const rc = o.rally_code;
    code = rc?.code ?? "";
    discount = rc?.made_at ? rc.amount : 0;
    booked = n;
    const live = !!rc?.made_at;
    const waiting = rc?.wanted !== undefined;
    steps.push({ label: "Code live in WeTravel", state: live && !waiting ? "done" : "now",
      detail: live ? `${code} takes ${usd(rc!.amount)} per person off${waiting ? `, waiting to change to ${usd(rc!.wanted!)}` : ""}` : `${code} not made yet` });
    steps.push({ label: "Friends booking", state: g.trued_up_at || past ? "done" : live ? "now" : "todo",
      detail: `${n} guest${n === 1 ? "" : "s"} booked, ${usd(rate)} per person, ${usd(groupSavings(n, rate))} saved by the group in all` });
    steps.push({ label: `Settle on the balance date${dep ? `, ${balanceDateText(dep)}` : ""}`, state: g.trued_up_at ? "done" : past ? "now" : "todo",
      detail: g.trued_up_at ? `Final ${usd(rate)} per person, marked ${niceDate(g.trued_up_at)}` : `Final discount is what the group reaches by then` });
    if (!held) { stage = "No departure"; next = "This rally has no departure, so its code can't be made. Delete it, or ask Claude to look."; }
    else if (waiting) {
      stage = live ? "Code change waiting" : "Code waiting";
      next = `${live ? `In WeTravel, delete ${code} on the ${depShort(dep)} trip and add it again` : `In WeTravel, add ${code} to the ${depShort(dep)} trip`} at ${usd(rc!.wanted!)} per person off, no use limit, and publish the trip. Then press Code is live.`;
      actions.push({ action: "code_live", dep, label: `Code is live at ${usd(rc!.wanted!)}`, note: live ? "" : `This emails ${o.first} that the code works.` });
    } else if (!live) { stage = "Making code"; next = "The code is being made in WeTravel on its own. Nothing to do."; }
    else if (g.trued_up_at) { stage = "Settled"; next = `Done. The final discount is ${usd(rate)} per person.`; }
    else if (past) {
      stage = "Settle now";
      next = `Before balances are taken, give each booking made with ${code} a custom discount in WeTravel for the difference between ${usd(rate)} and what the code took off, per person.${o.booked === "Yes" ? ` ${o.name} booked before the rally: take ${usd(rate)} per person off their balance${rate + LAUNCH_OFF > RATE_CAP ? `, or ${usd(RATE_CAP - LAUNCH_OFF)} if they booked with the launch code` : ""}.` : ""} Then press Mark settled.`;
      actions.push({ action: "trued_up", dep, label: "Mark settled" });
    } else { stage = "Booking"; next = `Nothing to do. The code rises on its own with each booking. Settle on ${balanceDateText(held)}.`; }
    if (held && g.status === "on" && !g.trued_up_at) {
      actions.push({ action: "save_count", dep, label: "Save count", quiet: true, inputs: [{ name: "deposits", label: "Guests booked with the code", type: "number", value: n }],
        note: `Only if the WeTravel count is wrong. Not counting ${o.first}; a couple counts as 2. Saving changes the code to match.` });
    }
    details.push(g.auto_at ? `WeTravel count ${niceDate(g.auto_at)}: ${g.auto_count ?? 0} guest${g.auto_count === 1 ? "" : "s"} on ${(g.auto_orders ?? []).length} booking${(g.auto_orders ?? []).length === 1 ? "" : "s"} made with the code.${(g.auto_count ?? 0) < n ? " That's lower than the saved count, which was kept: check for a cancellation." : ""}` : "No bookings counted from WeTravel yet. The count updates within about 5 minutes of each booking made with the code.");
    if (weeklyOn()) details.push(`${weekly} ${weekly === 1 ? "person gets" : "people get"} the weekly update.`);
  } else {
    // Started before one-code rallies (Mike, 19 Dec 2026: the tab was "still using the old premise"). Shown on the one
    // premise: it needs one date before its one public code can be made.
    steps.push({ label: "Pick one date", state: "now", detail: held ? `Has ${depShort(held)} from the older program` : "No date picked yet" });
    steps.push({ label: "Code live in WeTravel", state: "todo" });
    steps.push({ label: "Friends booking", state: "todo" });
    steps.push({ label: "Settle on the balance date", state: "todo" });
    stage = "Needs a date";
    next = `${o.first} started this rally before rallies had one public code, and it has no single date yet. Once ${o.first} picks one date, its code can be made.`;
  }
  if (o.message) actions.push({ action: o.message_hidden ? "show_msg" : "hide_msg", label: o.message_hidden ? "Show note on rally page" : "Hide note from rally page", quiet: true });
  actions.push({ action: "delete", label: "Delete rally", danger: true, confirm: `Delete ${o.first}'s rally and all its sign-ups? This can't be undone. Nobody is emailed.` });

  return {
    slug: o.slug, name: o.name, first: o.first, email: o.email, phone: o.phone || "",
    kind, kind_label: kind === "code" ? "One public code" : "Started before one-code rallies",
    started: o.created_at, departure: dep, departure_text: dep ? depShort(dep) : "", balance_date: dep ? balanceDateIso(dep) : "",
    code, discount, booked, stage, next, steps, actions, details,
    needs_you: kind !== "code" || actions.some((a) => !a.quiet && !a.danger),
    rally_url: rallyUrl(o), flyer_url: flyerUrl(o),
    message: o.message || "", message_hidden: !!o.message_hidden,
    booked_own: o.booked || "", expects: o.size || "",
    signups: joins.map((j) => ({ name: j.name, email: j.email, party: j.party, roommate: !!j.roommate, dates: j.departures.map(depShort), via: j.via || "", code: j.my_code?.code || "", at: j.created_at })),
  };
}

export async function rallyRows(ctx: any) {
  const orgs = await listOrgs(ctx);
  const seatsUsed: Record<string, number> = {};
  const joinsBy = new Map<string, Join[]>();
  for (const o of orgs) {
    joinsBy.set(o.token, await listJoins(ctx, o.token));
    for (const [d, g] of Object.entries(o.groups)) if (g.status === "confirmed") seatsUsed[d] = (seatsUsed[d] ?? 0) + (g.seats_awarded ?? 0);
  }
  const weekly = new Map<string, number>();
  if (weeklyOn()) for (const o of orgs) if (isCodeRally(o)) weekly.set(o.token, (await weeklyList(ctx, o)).length);
  return orgs.map((o) => rallyView(o, joinsBy.get(o.token) ?? [], seatsUsed, weekly.get(o.token) ?? 0)).sort((a, b) => b.started.localeCompare(a.started));
}

/** One button press. `g(name, max)` reads a field of the request. Returns the sentence to show. */
export async function rallyAct(ctx: any, o: Organizer, g: (k: string, max?: number) => string): Promise<string> {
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
      await weeklyForget(ctx, o.token);
      if ((await st2.get(`slug/${o.slug}`)) === o.token) await st2.delete(`slug/${o.slug}`);
      const ek = await emailKey(o.email);
      if ((await st2.get(`orgmail/${ek}`)) === o.token) await st2.delete(`orgmail/${ek}`);
      await st2.delete(`org/${o.token}`);
      return `${o.first}'s rally and its ${blobs.length} sign-up${blobs.length === 1 ? "" : "s"} were deleted. No email was sent.`;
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
    return flash || "Nothing changed.";
}
