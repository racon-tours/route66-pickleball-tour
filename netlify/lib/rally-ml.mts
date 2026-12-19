import { type Organizer, type Join, depText, rallyUrl, isLive, niceDate, HOLIDAYS, TZ, isRateRally, isCodeRally, GROUP_MIN, RATE_STEP, RATE_CAP } from "./rally.mts";
import { problem } from "./problem.mts";

/**
 * Book-by reminders: 12-guest rallies only (started before 11 PM Central, 17 Dec 2026), the only rallies with a booking
 * window; growing-discount rallies book until the departure (Mike, 18 Dec 2026). (Mike, 17 Dec 2026: "Build it", then "a reminder each day for all three days", switched off). When a
 * friend gets a group code, we add them to the MailerLite group "Rally Friends · Book-by reminder" with the fields the
 * reminder emails use. Three MailerLite automations email them at 8 AM Central: "Rally · Book-by reminder (day 1 of 3)"
 * on GL Book Day 1, "(day 2 of 3)" on GL Book Day 2 and "(last day)" on GL Book By. Book days 1 and 2 are the two
 * business days before the book-by date (weekends and HOLIDAYS skipped). A date already past sends nothing.
 *
 * Switch: RALLY_ML_REMINDER (Netlify env). Unset or anything but "on": nothing is sent to MailerLite. Live site only, so
 * test copies never add anyone. Short groups (seat check, version B) have no book-by window and are never added.
 * Never throws: a MailerLite failure sends a problem alert and never stops a code email.
 *
 * Existing subscribers keep their status (no "status" is sent), so someone who unsubscribed is not resubscribed.
 */
const ML = "https://connect.mailerlite.com/api";
const GROUP_ID = () => Netlify.env.get("RALLY_ML_GROUP_ID") || "207133543594198797";
export const mlReminderOn = () => (Netlify.env.get("RALLY_ML_REMINDER") || "").trim().toLowerCase() === "on";

/** YYYY-MM-DD of an instant in Central time (MailerLite date fields take a plain date). */
export const centralYmd = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

/** The two business days before a book-by date (Central), earliest first: the days the day 1 and day 2 reminders go. */
export function bookDaysBefore(bookBy: string): [string, string] {
  let day = new Date(`${centralYmd(bookBy)}T12:00:00Z`);
  const out: string[] = [];
  while (out.length < 2) {
    day = new Date(day.getTime() - 86400000);
    const ymd = day.toISOString().slice(0, 10);
    const dow = day.getUTCDay();
    if (dow !== 0 && dow !== 6 && !HOLIDAYS.has(ymd)) out.unshift(ymd);
  }
  return [out[0], out[1]];
}

export function reminderFields(o: Organizer, j: Join, dep: string, code: string, bookBy: string) {
  const [d1, d2] = bookDaysBefore(bookBy);
  return {
    name: j.first,
    gl_code: code,
    gl_group: o.first,
    gl_departure: depText(dep),
    gl_page: `${rallyUrl(o)}#book-group`,
    gl_book_by: centralYmd(bookBy),
    gl_book_day_1: d1,
    gl_book_day_2: d2,
    gl_book_by_text: niceDate(bookBy),
  };
}

export async function addToBookByReminder(o: Organizer, j: Join, dep: string, code: string, bookBy: string): Promise<boolean> {
  if (!mlReminderOn() || !isLive() || o.groups[dep]?.short) return false;
  const key = Netlify.env.get("MAILERLITE_API_KEY");
  if (!key) { await problem("rally reminder: MAILERLITE_API_KEY not set"); return false; }
  try {
    const r = await fetch(`${ML}/subscribers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: j.email, groups: [GROUP_ID()], fields: reminderFields(o, j, dep, code, bookBy) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) { await problem(`rally reminder ${o.slug} ${dep}: MailerLite ${r.status} ${(await r.text()).slice(0, 200)}`); return false; }
    return true;
  } catch (e) {
    await problem(`rally reminder ${o.slug} ${dep}: ${(e as Error).message}`);
    return false;
  }
}

/**
 * Join series (Mike, 17 Dec 2026: emails on days 0, 1, 3, 6, 10, 15, then weekly, switched off; reworded 18 Dec 2026 for
 * both kinds of rally with sign-ups: gl_rally_intro and gl_rally_line carry the part that differs). Code rallies have no
 * sign-ups, so they never use it. A friend who joins a rally and has no group code yet goes into the MailerLite group "Rally Friends · Join series"; the automation
 * "Rally · Join series (friends)" runs while they stay in it. When their group code goes out we take them out of the
 * group, and MailerLite stops the series (the trigger's "exit when no longer matches" is on).
 *
 * Switch: RALLY_ML_SERIES (Netlify env), separate from the reminder switch. Live site only. Never throws.
 */
/** The two lines of the join series that depend on the kind of rally. */
export function seriesLines(o: Organizer): { gl_rally_intro: string; gl_rally_line: string } {
  const cap = RATE_CAP.toLocaleString("en-US");
  if (isRateRally(o)) return {
    gl_rally_intro: `Here's how the group discount works: it starts at $${RATE_STEP} off per person and grows by $${RATE_STEP} with every friend who books, up to $${cap}. Everyone gets the group's final discount before balances are due, so the more of you who come, the better the deal for all.`,
    gl_rally_line: `The group discount grows by $${RATE_STEP} a person with every friend who books, up to $${cap}, and the rally page shows where it stands now.`,
  };
  return {
    gl_rally_intro: `Each departure needs ${GROUP_MIN} people for the group to be on. The rally page shows how many have picked each date so far, and how many more you need.`,
    gl_rally_line: `Each date needs ${GROUP_MIN} people, and the rally page shows how many more each one needs.`,
  };
}

const SERIES_GROUP_ID = () => Netlify.env.get("RALLY_ML_SERIES_GROUP_ID") || "207149657010210095";
export const mlSeriesOn = () => (Netlify.env.get("RALLY_ML_SERIES") || "").trim().toLowerCase() === "on";

async function ml(path: string, init: RequestInit = {}): Promise<Response> {
  const key = Netlify.env.get("MAILERLITE_API_KEY") || "";
  return fetch(`${ML}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
}

export async function addToJoinSeries(o: Organizer, j: Join): Promise<boolean> {
  if (!mlSeriesOn() || !isLive() || isCodeRally(o)) return false;
  if (!Netlify.env.get("MAILERLITE_API_KEY")) { await problem("rally series: MAILERLITE_API_KEY not set"); return false; }
  try {
    const r = await ml("/subscribers", {
      method: "POST",
      body: JSON.stringify({ email: j.email, groups: [SERIES_GROUP_ID()], fields: { name: j.first, gl_group: o.first, gl_rally_page: rallyUrl(o), ...seriesLines(o) } }),
    });
    if (!r.ok) { await problem(`rally series ${o.slug}: MailerLite ${r.status} ${(await r.text()).slice(0, 200)}`); return false; }
    return true;
  } catch (e) {
    await problem(`rally series ${o.slug}: ${(e as Error).message}`);
    return false;
  }
}

/** Take a friend out of the join series (their group code, or their own code on a growing-discount rally, went out). Not in MailerLite, or not in the group: fine. */
export async function removeFromJoinSeries(o: Organizer, email: string): Promise<boolean> {
  if (!mlSeriesOn() || !isLive()) return false;
  if (!Netlify.env.get("MAILERLITE_API_KEY")) return false;
  try {
    const g = await ml(`/subscribers/${encodeURIComponent(email)}`);
    if (g.status === 404) return true;
    if (!g.ok) { await problem(`rally series out ${o.slug}: MailerLite ${g.status}`); return false; }
    const id = ((await g.json()) as any)?.data?.id;
    if (!id) return true;
    const d = await ml(`/subscribers/${id}/groups/${SERIES_GROUP_ID()}`, { method: "DELETE" });
    if (!d.ok && d.status !== 404) { await problem(`rally series out ${o.slug}: MailerLite ${d.status}`); return false; }
    return true;
  } catch (e) {
    await problem(`rally series out ${o.slug}: ${(e as Error).message}`);
    return false;
  }
}
