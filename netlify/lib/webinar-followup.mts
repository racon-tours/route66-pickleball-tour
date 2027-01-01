import { getStore } from "@netlify/blobs";
import { zoom } from "./zoom.mts";
import { problem, ok } from "./problem.mts";

/**
 * Info session follow-up (gap found 30 Dec 2026: nobody who signed up for a Tuesday session heard from us afterwards).
 * Three hours after a session ends, everyone registered for it joins the MailerLite group in WEBINAR_FOLLOWUP_GROUP_ID,
 * which starts the follow-up email. It reads Zoom, so it covers sign-ups on our form and on Zoom's own page.
 *
 * Switch: WEBINAR_FOLLOWUP (Netlify env) = "on". Anything else: nothing is read or sent. Live site only.
 * Left out: our tests, sign-ups Zoom shows as cancelled, and booked guests. No "status" is sent to MailerLite, so
 * someone who unsubscribed stays unsubscribed. Sessions that ended more than 3 days ago are never picked up, so
 * switching it on doesn't email old registrants. Each person is added once per session.
 */
const ML = "https://connect.mailerlite.com/api";
const HOUR = 3600_000;
/** No session that ended before Tue 5 Jan 2027 is ever picked up: the first follow-up goes the evening of 5 Jan (Mike, 1 Jan 2027). */
const FIRST = Date.parse("2027-01-05T00:00:00Z");
const TOPIC = /\binfo(rmation)? session\b/i;
const BOOKED = ["206395851234346749", "206677698991359475"]; // Booked Guests, Booked Guests · Group
const TEST = /^tourcwe\+|@(pickle\.tours|tourcwe\.com|nichols\.mortgage)$|^(tourcwe|pickle\.dot\.tours)@gmail\.com$/i;
const env = (n: string) => (Netlify.env.get(n) || "").trim();

type Ended = { meeting: number; occ: string; end: number };

/** Info sessions that ended between 3 hours and 3 days before `now`. */
export async function ended(now: number): Promise<Ended[]> {
  const ids = new Set<number>([Number(env("WEBINAR_FOLLOWUP_MEETING")) || 83267233703]);
  for (const type of ["upcoming_meetings", "previous_meetings"]) {
    const r = await zoom(`/users/me/meetings?type=${type}&page_size=300`);
    if (!r.ok) throw new Error(`Zoom meeting list ${r.status}`);
    for (const m of r.body.meetings ?? []) if (TOPIC.test(m.topic ?? "")) ids.add(m.id);
  }
  const out: Ended[] = [];
  for (const id of ids) {
    const r = await zoom(`/meetings/${id}?show_previous_occurrences=true`);
    if (r.status === 404) continue; // deleted
    if (!r.ok) throw new Error(`Zoom meeting ${id} ${r.status}`);
    const d = r.body;
    const list = d.occurrences?.length
      ? d.occurrences.filter((o: any) => o.status !== "deleted").map((o: any) => ({ occ: String(o.occurrence_id), start: o.start_time, mins: o.duration ?? d.duration ?? 30 }))
      : d.start_time ? [{ occ: "", start: d.start_time, mins: d.duration ?? 30 }] : [];
    for (const o of list) {
      const end = Date.parse(o.start) + o.mins * 60_000;
      if (end > FIRST && end <= now - 3 * HOUR && end > now - 72 * HOUR) out.push({ meeting: id, occ: o.occ, end });
    }
  }
  return out;
}

async function registrants(s: Ended): Promise<{ email: string; first: string }[]> {
  const out: { email: string; first: string }[] = [];
  let next = "";
  do {
    const q = new URLSearchParams({ status: "approved", page_size: "300", ...(s.occ ? { occurrence_id: s.occ } : {}), ...(next ? { next_page_token: next } : {}) });
    const r = await zoom(`/meetings/${s.meeting}/registrants?${q}`);
    if (!r.ok) throw new Error(`Zoom registrants ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`);
    for (const x of r.body.registrants ?? []) if (x.email) out.push({ email: String(x.email).trim().toLowerCase(), first: String(x.first_name ?? "").trim() });
    next = r.body.next_page_token || "";
  } while (next);
  return out;
}

async function ml(path: string, init: RequestInit = {}) {
  return fetch(ML + path, { ...init, headers: { Authorization: `Bearer ${env("MAILERLITE_API_KEY")}`, "Content-Type": "application/json", Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
}

export async function webinarFollowup(now = Date.now(), live = true) {
  const out = { sessions: 0, added: 0, skipped: 0, failed: 0 };
  if (!live || env("WEBINAR_FOLLOWUP") !== "on") return out;
  const group = env("WEBINAR_FOLLOWUP_GROUP_ID");
  if (!group || !env("MAILERLITE_API_KEY")) { await problem("webinar-followup: MailerLite key or group not set"); return out; }
  const store = getStore("webinar-followup");
  let list: Ended[];
  try { list = await ended(now); } catch (e) { await problem("webinar-followup: could not read the sessions", e); return out; }
  for (const s of list) {
    out.sessions++;
    let people;
    try { people = await registrants(s); } catch (e) { out.failed++; await problem("webinar-followup: could not read the sign-ups", e); continue; }
    for (const p of people) {
      const key = `${s.meeting}-${s.occ || "one"}/${encodeURIComponent(p.email)}`;
      if (TEST.test(p.email) || (await store.get(key))) { out.skipped++; continue; }
      try {
        const cur = await ml(`/subscribers/${encodeURIComponent(p.email)}`);
        if (!cur.ok && cur.status !== 404) throw new Error(`MailerLite look-up ${cur.status}`);
        const groups = cur.ok ? ((await cur.json())?.data?.groups ?? []).map((g: any) => String(g.id)) : [];
        if (groups.some((g: string) => BOOKED.includes(g))) { await store.set(key, "booked"); out.skipped++; continue; }
        const r = await ml("/subscribers", { method: "POST", body: JSON.stringify({ email: p.email, ...(p.first ? { fields: { name: p.first } } : {}), groups: [group] }) });
        if (!r.ok) throw new Error(`MailerLite add ${r.status}`);
        await store.set(key, new Date(now).toISOString());
        out.added++;
      } catch (e) { out.failed++; await problem("webinar-followup: could not add someone", e); }
    }
  }
  if (out.added) ok("webinar-followup", out);
  return out;
}
