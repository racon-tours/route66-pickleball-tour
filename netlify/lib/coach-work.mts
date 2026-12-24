/**
 * Coaches on work.pickle.tours (Mike, 18 Dec 2026: "our backend admin should all be accessible from work.pickle.tours").
 * The dashboard draws the Coaches pages from coachView() and sends button presses to coachAct(), both through
 * /api/work/coaches with the shared key (fromWork in rally-work.mts). Same shape as rallyView(), so the page draws both.
 */
import { balanceReached, balanceDateIso, balanceDateText, depShort, niceDate } from "./rally.mts";
import {
  type Coach, listCoaches, putCoach, forgetCoach, freeSeats, freeSeatsReady, courtsOf, nextTier, feeSeats, isFeatured, isOn, earnsSouvenir, possessive,
  coachUrl, coachKitUrl, packetUrl, FEE_PP, OFF_PP, COURTS_MAX, TIERS,
} from "./coach.mts";
import { approveCoach, codeOff, releaseCode, sendPacket } from "./coach-code.mts";
import type { WAction, WStep } from "./rally-work.mts";

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/** One coach: where they stand, the one thing to do next, and the buttons for it. `courts` = courts earned by every
 *  coach on this departure together. */
export function coachView(c: Coach, courts = courtsOf(c.seats)) {
  const n = c.seats, on = isOn(c), past = balanceReached(c.dep), earned = freeSeats(n), ready = freeSeatsReady(c), applied = c.seats_applied ?? 0;
  const actions: WAction[] = [], details: string[] = [];
  const own = (c.orders ?? []).some((o) => o.coach), up = nextTier(n);
  const steps: WStep[] = [
    { label: "Signed up", state: "done", detail: niceDate(c.created_at) },
    { label: "Checked and switched on", state: c.approved_at ? "done" : "now", detail: c.approved_at ? `${niceDate(c.approved_at)}${c.approved_by ? `, by ${c.approved_by}` : ""}` : "Certification and insurance to check" },
    { label: "Agreement signed", state: c.contract ? "done" : earned ? "now" : "todo", detail: c.contract ? `${c.contract.name}, ${niceDate(c.contract.at)}` : "Needed before any free seat" },
    ...TIERS.map((t): WStep => ({ label: `${t.at} seats: ${t.short.replace(/^Your/, "their").replace(/^[AF]/, (x) => x.toLowerCase())}`, state: n >= t.at ? "done" : on && up === t ? "now" : "todo", detail: up === t ? `${many(t.at - n, "seat")} to go` : undefined })),
    { label: `Count settled on ${balanceDateText(c.dep)}`, state: c.settled ? "done" : past ? "now" : "todo", detail: c.settled ? `Final count ${many(c.settled.seats, "seat")}` : "75 days before departure" },
  ];
  let stage = "", next = "";

  if (!c.approved_at) {
    stage = "To check";
    next = `Check ${c.first}'s certification (${c.cert}) and ask for proof of coaching insurance. Approving makes ${c.code} in WeTravel, opens the page, and emails ${c.first}.`;
    actions.push({ action: "approve", label: "Approve and switch on", inputs: [
      { name: "cert_ok", label: "I've checked the certification", type: "checkbox" },
      { name: "insurance_ok", label: "I've seen proof of insurance", type: "checkbox" }] });
    actions.push({ action: "delete", label: "Delete sign-up", danger: true, confirm: `Delete ${c.name}'s sign-up, page and kit? This can't be undone. Nobody is emailed.` });
  } else if (c.off_at) {
    stage = "Off"; next = `Switched off ${niceDate(c.off_at)}. Bookings already made with ${c.code} still count.`;
    actions.push({ action: "approve", label: "Switch back on", quiet: true, inputs: [
      { name: "cert_ok", label: "Certification is still current", type: "checkbox" }, { name: "insurance_ok", label: "Insurance is still current", type: "checkbox" }] });
  } else if (c.settled) {
    stage = "Settled"; next = `Pay ${usd(c.settled.fee_seats * FEE_PP)} within 30 days after the departure ends, less ${usd(FEE_PP)} for anyone who didn't travel. A W-9 has to be on file first.${earnsSouvenir(c.settled.seats) ? ` ${possessive(c.first)} group earned the customized souvenir, so have it ready for the departure.` : ""}`;
  } else if (past) {
    const owes = Math.max(0, applied - earned), more = Math.max(0, ready - applied);
    stage = "Settle now";
    next = `The final count is ${many(n, "seat")}, which earns ${many(earned, "free seat")}. ${owes ? `${many(applied, "free seat")} ${applied === 1 ? "was" : "were"} applied, so take ${owes === 1 ? "that discount" : `${owes} of those discounts`} back off in WeTravel: ${c.first} now pays for ${owes === 1 ? "it" : "them"}. ` : more ? `Apply ${many(more, "more free seat")} in WeTravel first. ` : ""}Then press Settle the count.`;
    actions.push({ action: "settle", label: "Settle the count", confirm: `Make ${n} the final count for ${c.name}? It can't be changed here afterward.` });
  } else if (earned > applied && !c.contract) {
    stage = "Needs signature"; next = `${c.first} has earned ${many(earned, "free seat")} but hasn't signed the agreement. It can be signed from ${c.first}'s kit page.`;
  } else if (isFeatured(c) && !c.packet) {
    stage = "Send packet"; next = `${c.first} is the featured coach. Look over the packet, then send it to every passenger on the departure.`;
  } else if (ready > applied) {
    stage = "Free seat to apply";
    next = `In WeTravel, take the full price of ${ready - applied === 1 ? "a seat" : `${ready - applied} seats`} in a two-player room off ${applied === 0 ? `${c.first}'s own booking${own ? "" : ", which hasn't been made with the code yet"}` : "the booking of the guest they name"}. Then press the button.`;
  } else {
    stage = "Filling seats"; next = up ? `Nothing to do. ${many(up.at - n, "more seat")} to the next step.` : "Nothing to do. The group is at 24 or more.";
  }
  if (on && !c.settled) {
    if (isFeatured(c)) actions.push({ action: "packet", label: c.packet ? "Send to new passengers now" : "Send the packet to every passenger", quiet: !!c.packet,
      note: c.packet ? "Anyone who books from now on also gets it on their own, once a day." : "It goes out by email, once per person. Later bookers get it on their own.",
      confirm: c.packet ? undefined : `Email ${c.name}'s packet to every passenger on ${depShort(c.dep)}?` });
    if (ready > applied) actions.push({ action: "seat", label: `Free seat ${applied + 1} is applied` });
  }
  if (on) actions.push({ action: "off", label: "Switch off page and code", danger: true, confirm: `Take ${c.code} out of WeTravel and close ${c.name}'s page? Bookings already made still count. Nobody is emailed.` });

  details.push(c.seats_at ? `WeTravel count ${niceDate(c.seats_at)}: ${many(n, "seat")} on ${many((c.orders ?? []).filter((o) => o.guests).length, "booking")}.` : "No bookings counted yet. The count updates within about 5 minutes of each booking made with the code.");
  if (n) details.push(own ? `${c.first}'s own booking is in the count.` : `${c.first}'s own booking isn't in the count yet, or was made with another email.`);
  if (courts > COURTS_MAX) details.push(`All coaches on this departure have earned ${courts} courts together, and only ${COURTS_MAX} can be given.`);
  if (c.packet) details.push(`Packet sent to ${many(Object.keys(c.packet.sent).length, "passenger")}, first on ${niceDate(c.packet.on_at)}.${c.packet.no_email ? ` ${many(c.packet.no_email, "traveler")} had no email in WeTravel.` : ""}${isFeatured(c) ? "" : " The group has since dropped below 24, so it has stopped going out."}`);
  if (c.checked) details.push("Certification checked and proof of insurance seen when approved.");

  return {
    slug: c.slug, name: c.name, first: c.first, email: c.email, phone: c.phone, kind_label: "Coach", started: c.created_at,
    departure: c.dep, departure_text: depShort(c.dep), balance_date: balanceDateIso(c.dep), code: c.code, discount: OFF_PP,
    seats: n, courts: courtsOf(n), free_seats: earned, seats_applied: applied, fees: feeSeats(c) * FEE_PP, signed: !!c.contract,
    stage, next, steps, actions, details, needs_you: actions.some((a) => !a.quiet && !a.danger),
    teaches: c.teaches, cert: c.cert, expects: c.expected || "", bio: c.bio,
    page_url: `${coachUrl(c)}${on ? "" : `?k=${c.token}`}`, kit_url: coachKitUrl(c), packet_url: `${packetUrl(c)}?k=${c.token}`,
  };
}

export async function coachRows(ctx: any) {
  const all = await listCoaches(ctx), courts: Record<string, number> = {};
  for (const c of all) if (isOn(c)) courts[c.dep] = (courts[c.dep] ?? 0) + courtsOf(c.seats);
  return all.map((c) => coachView(c, courts[c.dep]));
}

/** One button press. Returns the sentence to show. Every press checks again that its step is open. */
export async function coachAct(ctx: any, c: Coach, b: Record<string, unknown>, who: string): Promise<{ ok: boolean; message: string }> {
  const say = (message: string, ok = true) => ({ ok, message });
  switch (String(b.action ?? "")) {
    case "approve": {
      if (isOn(c)) return say(`${c.name} is already on.`);
      if (b.cert_ok !== true || b.insurance_ok !== true) return say("Tick both boxes first. Nothing was switched on.", false);
      const r = await approveCoach(ctx, c, who, { cert: true, insurance: true });
      return r.ok ? say(`${c.code} is live and ${c.first}'s page is open. ${c.first} was emailed.`) : say(r.error ?? "Nothing was switched on.", false);
    }
    case "delete": {
      if (c.approved_at) return say("Only a sign-up that was never approved can be deleted. Switch this one off instead.", false);
      await releaseCode(c); await forgetCoach(ctx, c);
      return say(`${c.name}'s sign-up was deleted. No email was sent.`);
    }
    case "off": {
      if (!isOn(c)) return say("That page is already off.", false);
      if (!(await codeOff(c))) return say(`${c.code} couldn't be taken out of WeTravel, so nothing was changed. A problem alert went to the team.`, false);
      c.off_at = new Date().toISOString(); await putCoach(ctx, c);
      return say(`${c.code} is out of WeTravel and ${c.first}'s page is closed. No email was sent.`);
    }
    case "seat": {
      if (!isOn(c) || c.settled || freeSeatsReady(c) <= (c.seats_applied ?? 0)) return say("There's no free seat to apply right now. Nothing was changed.", false);
      c.seats_applied = (c.seats_applied ?? 0) + 1; await putCoach(ctx, c);
      return say(`Free seat ${c.seats_applied} marked as applied.`);
    }
    case "packet": {
      const r = await sendPacket(ctx, c);
      return r.ok ? say(`${r.sent ? `Sent to ${many(r.sent, "passenger")}.` : "Everyone on the departure already has it."}${r.no_email ? ` ${many(r.no_email, "traveler")} ${r.no_email === 1 ? "has" : "have"} no email in WeTravel yet.` : ""}`) : say(r.error!, false);
    }
    case "settle": {
      if (!isOn(c) || c.settled || !balanceReached(c.dep)) return say("The count is settled on the balance date. Nothing was changed.", false);
      c.settled = { at: new Date().toISOString(), seats: c.seats, fee_seats: feeSeats(c) }; await putCoach(ctx, c);
      return say(`Settled at ${many(c.seats, "seat")}.${earnsSouvenir(c.seats) ? " Order the group's customized souvenir now." : ""}`);
    }
  }
  return say("Nothing changed.", false);
}
