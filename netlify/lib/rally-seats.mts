import {
  type Organizer, listOrgs, listJoins, tally, groupOf, putOrg, rallyDeparture, joinableDates, depStartIso, depText,
  send, NOTIFY_TO, GROUP_MIN, DEP, isLive, isRateRally,
} from "./rally.mts";
import { requestGroupCode, autoCodesOn, leaderHookKey } from "./rally-code.mts";
import { problem } from "./problem.mts";

/**
 * Daily rally seat check (Mike, 17 Dec 2026): "add in some daily checks regarding availability so we can notify the
 * organizer that their rally was unsuccessful because less than 13 seats remain and offer them a group code that will
 * give the whole group $500 off for that departure, first come first served on remaining seats."
 *
 * For each rally still forming (no departure yet), the departure most of its friends picked (the earlier date on a tie)
 * is its lead. If WeTravel shows fewer than SHORT_AT seats left on the lead, the group is marked short and its code is
 * asked for, exactly as when a departure reaches 12. The code comes back through /api/rally/code and goes out in the
 * "didn't reach 12" wording (version B), to every friend who picked the departure and to the organizer.
 *
 * Rate rallies (started on or after RATE_TERMS_FROM, see rally.mts) are skipped: they have no 12 to reach.
 *
 * Switch: RALLY_SEAT_CHECK (Netlify env). Unset or "off": nothing runs. "dry": the team gets a report of what it would
 * do, nothing changes and nobody else is emailed. "on": it acts. Seats come from the club-kit Worker (GET /rally-seats),
 * which holds the WeTravel key.
 */
export const SHORT_AT = 13;
export type SeatMode = "off" | "dry" | "on";
export const seatMode = (): SeatMode => {
  const v = (Netlify.env.get("RALLY_SEAT_CHECK") || "off").trim().toLowerCase();
  return v === "on" ? "on" : v === "dry" ? "dry" : "off";
};

const seatsUrl = () => new URL(Netlify.env.get("LEADER_HOOK_URL") || "https://kit.pickle.tours/leader-signup").origin + "/rally-seats";

/** Seats left per departure from the Worker, or null (and a problem alert) when it can't be read. */
export async function fetchSeats(): Promise<Record<string, number> | null> {
  if (!autoCodesOn()) { await problem("rally seat check: LEADER_HOOK_KEY is not set, so seats can't be read"); return null; }
  try {
    const r = await fetch(seatsUrl(), { headers: { Authorization: `Bearer ${leaderHookKey()}` }, signal: AbortSignal.timeout(60000) });
    const b = (await r.json().catch(() => null)) as { ok?: boolean; seats?: Record<string, number> } | null;
    if (!r.ok || !b?.ok || !b.seats) { await problem(`rally seat check: seats not read, HTTP ${r.status}`); return null; }
    return b.seats;
  } catch (e) {
    await problem(`rally seat check: seats not read: ${(e as Error).message}`);
    return null;
  }
}

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

/** The departure a forming rally is heading for: most picks among the dates friends may pick, earlier date on a tie. */
function leadOf(o: Organizer, t: Record<string, number>): string {
  return joinableDates(o)
    .filter((d) => (t[d] ?? 0) > 0 && groupOf(o, d).status === "forming" && depStartIso(d) > today())
    .sort((a, b) => (t[b] ?? 0) - (t[a] ?? 0) || a.localeCompare(b))[0] ?? "";
}

/**
 * Run the check. `act` false only reports. Returns one line per rally it would act on or flag.
 */
export async function seatCheck(ctx: any, seats: Record<string, number>, act: boolean): Promise<string[]> {
  const lines: string[] = [];
  for (const o of await listOrgs(ctx)) {
    if (isRateRally(o)) continue;                       // rate rallies have no minimum, so nothing to rescue
    if (rallyDeparture(o)) continue;                    // already has its departure (code asked for, out or confirmed)
    const t = tally(await listJoins(ctx, o.token));
    const d = leadOf(o, t);
    if (!d || !DEP[d]) continue;
    const n = t[d] ?? 0, left = seats[d];
    if (n >= GROUP_MIN) continue;                       // reached 12: the normal path handles it
    if (typeof left !== "number" || left >= SHORT_AT) continue;
    const who = `${o.first} (${o.slug}), ${depText(d)}: ${n} of ${GROUP_MIN} picked, ${left} seat${left === 1 ? "" : "s"} left`;
    if (left <= 0) { lines.push(`${who}. Sold out, so no code was offered. Nothing sent.`); continue; }
    if (!act) { lines.push(`${who}. Would send the $500 code (version B).`); continue; }
    o.groups[d] = { ...groupOf(o, d), status: "waiting_code", reached_at: new Date().toISOString(), short: true, short_seats: left };
    await putOrg(ctx, o);
    const asked = await requestGroupCode(o, d);
    lines.push(`${who}. ${asked ? "Code asked for; it goes out in the version B emails when it comes back." : "Code request failed; send it from rally admin."}`);
  }
  return lines;
}

/** The daily run: reads the switch, reads seats, acts or reports, and emails the team only when there is something. */
export async function dailySeatCheck(ctx: any): Promise<void> {
  const mode = seatMode();
  if (mode === "off") { console.log("rally seat check: off"); return; }
  const seats = await fetchSeats();
  if (!seats) return;
  const lines = await seatCheck(ctx, seats, mode === "on");
  console.log("rally seat check", mode, Object.keys(seats).length, "departures,", lines.length, "rallies");
  if (!lines.length) return;
  const head = mode === "on" ? "The daily seat check acted on these rallies:" : "Dry run: the daily seat check would act on these rallies. Nothing was changed or sent.";
  const body = `${head}\n\n- ${lines.join("\n- ")}\n`;
  await send(ctx, {
    to: NOTIFY_TO(), subject: `Rally seat check${mode === "dry" ? " (dry run)" : ""}: ${lines.length} rall${lines.length === 1 ? "y" : "ies"}${isLive() ? "" : " [test copy]"}`,
    html: `<p>${head}</p><ul>${lines.map((l) => `<li>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</li>`).join("")}</ul>`, text: body,
  });
}
