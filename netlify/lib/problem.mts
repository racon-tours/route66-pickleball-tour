import { getStore } from "@netlify/blobs";

/**
 * Site health alerts (Mike, 14 Dec 2026: "make sure we've got checks in place to make sure these things are working").
 *
 * problem(...)  logs like console.error AND emails an alert, so a broken form is noticed the same day instead of
 *               failing quietly. One email per kind of problem per hour at most (kept in the "site-alerts" blob store,
 *               shared by every function), so a flood of failures can't flood the inbox.
 * trap(form)    logs a hit on a hidden anti-spam box. No email (bots can trigger these at will); the daily log check
 *               counts them. Real guests filling a box by autofill is how the info session sign-ups were lost.
 * ok(form, ...) logs one line per real, completed submission, so the logs show how many sign-ups actually landed.
 *
 * Alerts go to ALERT_TO (Netlify env), or mike@pickle.tours, from the site's Resend sender.
 */

const HOUR = 3600_000;
const local: Record<string, number> = {};

const keyOf = (first: unknown) =>
  String(first ?? "problem").replace(/https?:\S+/g, "").replace(/\d+/g, "#").replace(/[^\w# :-]/g, "").trim().slice(0, 80) || "problem";

const text = (a: unknown) =>
  a instanceof Error ? `${a.name}: ${a.message}` : typeof a === "string" ? a : (() => { try { return JSON.stringify(a); } catch { return String(a); } })();

async function seenRecently(key: string, every: number): Promise<boolean> {
  const now = Date.now();
  if (local[key] && now - local[key] < every) return true;
  local[key] = now;
  try {
    const store = getStore("site-alerts");
    const last = Number(await store.get(key)) || 0;
    if (now - last < every) return true;
    await store.set(key, String(now));
  } catch (e) {
    console.warn("problem: alert store unavailable", text(e)); // still send; the in-memory check limits repeats
  }
  return false;
}

export async function problem(...args: unknown[]): Promise<void> {
  return alertEvery(HOUR, keyOf(args[0]), ...args);
}

/** Same as problem(), with its own repeat window and key (e.g. one email per guest, or once a day). */
export async function alertEvery(every: number, key: string, ...args: unknown[]): Promise<void> {
  console.error(...args);
  try {
    if (await seenRecently(key, every)) return;
    const rk = Netlify.env.get("RESEND_API_KEY");
    if (!rk) { console.error("problem: RESEND_API_KEY not set, alert not sent"); return; }
    const when = new Date().toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" });
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Pickle Dot Tours website <noreply@pickle.tours>",
        to: [Netlify.env.get("ALERT_TO") || "mike@pickle.tours"],
        subject: `Website problem: ${keyOf(args[0])}`.slice(0, 120),
        text:
          `route66pickleballtour.com hit a problem at ${when} Central:\n\n${args.map(text).join(" ").slice(0, 2000)}\n\n` +
          `Repeats of this same problem in the next ${every >= 86400_000 ? "day" : every >= 2 * HOUR ? Math.round(every / HOUR) + " hours" : "hour"} won't send another email. ` +
          `Full details are in the Netlify function logs for route66pickleballtour.com.\n`,
      }),
    });
    if (!r.ok) console.error(`problem: Resend ${r.status} ${(await r.text()).slice(0, 200)}`);
  } catch (e) {
    console.error("problem: alert failed", text(e));
  }
}

/** A short good-news email to Mike (same sender and address as the alerts). Never throws: a sign-up must not fail over it. */
export async function notice(subject: string, body: string): Promise<void> {
  try {
    const rk = Netlify.env.get("RESEND_API_KEY");
    if (!rk) { console.error("notice: RESEND_API_KEY not set, not sent"); return; }
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "Pickle Dot Tours website <noreply@pickle.tours>", to: [Netlify.env.get("ALERT_TO") || "mike@pickle.tours"], subject: subject.slice(0, 120), text: body.slice(0, 2000) }),
    });
    if (!r.ok) console.error(`notice: Resend ${r.status}`);
  } catch (e) { console.error("notice: failed", text(e)); }
}

export function trap(form: string, extra: Record<string, unknown> = {}): void {
  console.warn("form trap", JSON.stringify({ form, ...extra }));
}

export function ok(form: string, extra: Record<string, unknown> = {}): void {
  console.log("form ok", JSON.stringify({ form, ...extra }));
}
