import type { Config } from "@netlify/functions";
import { problem, alertEvery, notice, trap, ok } from "../lib/problem.mts";
import { zoom } from "../lib/zoom.mts";
import { getStore } from "@netlify/blobs";

/**
 * Tuesday webinar sign-up, used by the widget at pickle.tours/webinars/widget.js so guests register
 * without leaving our sites (Mike, 1 Dec 2026).
 *   GET  /api/webinar?kind=info-session   the series' registration questions, read live from Zoom
 *   POST /api/webinar              registers one person for one Tuesday; Zoom emails the join link
 * Zoom keys: Server-to-Server OAuth app "Pickle Dot Tours site", 1Password item "Zoom Signup Embed API"
 * (vault RaconTours), stored here as ZOOM_ACCOUNT_ID / ZOOM_CLIENT_ID / ZOOM_CLIENT_SECRET.
 * Sessions are read live from Zoom: every upcoming meeting whose topic matches a series below is that series,
 * so a new or replacement Zoom series is picked up by its name (keep "Clubs", "Travel Advisors" or
 * "Info Session" in the topic). The meeting numbers are only a fallback if the meeting list can't be read.
 */

const SERIES: Record<string, { match: RegExp; fallback: number }> = {
  // "clubs" was retired 28 Dec 2026 (Mike: "Take it down now"); its Zoom dates are cancelled.
  "advisors": { match: /\badvisors?\b/i, fallback: 76697072756 },
  "info-session": { match: /\binfo(rmation)? session\b/i, fallback: 83267233703 },
};

type Session = { id: string; start: string; minutes: number };
const sCache: { at: number; meetings: { id: number; topic: string }[] } = { at: 0, meetings: [] };
const dCache: Record<number, { until: number; det: any }> = {};

async function meetingsFor(kind: string): Promise<number[]> {
  if (Date.now() - sCache.at > 5 * 60000) {
    const r = await zoom(`/users/me/meetings?type=upcoming_meetings&page_size=300`);
    if (r.ok) {
      const seen = new Map<number, string>();
      for (const m of r.body.meetings ?? []) seen.set(m.id, m.topic ?? "");
      sCache.meetings = [...seen].map(([id, topic]) => ({ id, topic }));
      sCache.at = Date.now();
    }
  }
  const ids = sCache.meetings.filter((m) => SERIES[kind].match.test(m.topic)).map((m) => m.id);
  return ids.length ? ids : [SERIES[kind].fallback];
}

async function detail(id: number) {
  const c = dCache[id];
  if (c && c.until > Date.now()) return c.det;
  const r = await zoom(`/meetings/${id}`);
  if (!r.ok) throw new Error(`Zoom meeting ${id} ${r.status}`);
  dCache[id] = { until: Date.now() + 5 * 60000, det: r.body };
  return r.body;
}

/** Upcoming sessions across every Zoom meeting in the series, soonest first. id = "<meeting>:<occurrence>". */
async function sessions(kind: string): Promise<Session[]> {
  const out: Session[] = [];
  for (const id of await meetingsFor(kind)) {
    const d = await detail(id);
    const mins = d.duration ?? 30;
    const occ = d.occurrences?.length
      ? d.occurrences.filter((o: any) => o.status === "available").map((o: any) => ({ occ: o.occurrence_id, start: o.start_time, mins: o.duration ?? mins }))
      : d.start_time ? [{ occ: "", start: d.start_time, mins }] : [];
    for (const o of occ) {
      if (Date.parse(o.start) + o.mins * 60000 > Date.now()) out.push({ id: `${id}:${o.occ}`, start: o.start, minutes: o.mins });
    }
  }
  return out.sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).slice(0, 8);
}

const ORIGINS = ["https://pickle.tours", "https://route66pickleballtour.com"];

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") ?? "";
  const ok = ORIGINS.includes(o) || /^https:\/\/[a-z0-9-]+--[a-z0-9-]+\.netlify\.app$/.test(o) || /^http:\/\/localhost(:\d+)?$/.test(o);
  return {
    "Access-Control-Allow-Origin": ok ? o : ORIGINS[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

type Questions = { questions: { field_name: string; required: boolean }[]; custom_questions: { title: string; type: string; required: boolean; answers: string[] }[] };
const qCache: Record<string, { q: Questions; until: number }> = {};

/** One meeting's questions, or (no meeting given) the main series' questions, which are what the form asks.
 *  A short add-on series (Dec 22 and 29, 2026) can have fewer questions than the main one. */
async function questions(kind: string, meeting?: number): Promise<Questions> {
  const ids = await meetingsFor(kind);
  const id = meeting ?? (ids.includes(SERIES[kind].fallback) ? SERIES[kind].fallback : ids[0]);
  const c = qCache[id];
  if (c && c.until > Date.now()) return c.q;
  const r = await zoom(`/meetings/${id}/registrants/questions`);
  if (!r.ok) throw new Error(`Zoom questions ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`);
  const q = { questions: r.body.questions ?? [], custom_questions: r.body.custom_questions ?? [] };
  qCache[id] = { q, until: Date.now() + 10 * 60000 };
  return q;
}

/**
 * Past sessions (info-session page, Mike 2 Dec 2026). GET /api/webinar?kind=info-session&past=1 lists the series'
 * Zoom cloud recordings from the last six months, newest first. A recording is listed ONLY when its sharing is set
 * to "publicly" in Zoom (Recordings -> Share), so nothing reaches the site until someone turns sharing on for it.
 * Needs the Zoom app scope cloud_recording:read (recording list + recording settings); without it the list is empty
 * and the failure is logged. YOUTUBE below is for any session re-hosted elsewhere: { title, start, url }.
 */
type Recording = { title: string; start: string; minutes: number; url: string };
const YOUTUBE: Record<string, Recording[]> = { "info-session": [] };
const rCache: Record<string, { until: number; list: Recording[]; error: boolean }> = {};
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const uuidPath = (u: string) => (u.startsWith("/") || u.includes("//") ? encodeURIComponent(encodeURIComponent(u)) : encodeURIComponent(u));

async function recordings(kind: string): Promise<{ list: Recording[]; error: boolean }> {
  const c = rCache[kind];
  if (c && c.until > Date.now()) return c;
  let error = false;
  const found: Recording[] = [];
  for (let m = 0; m < 6; m++) {
    const to = new Date(Date.now() - m * 30 * 86400000 + 86400000), from = new Date(to.getTime() - 30 * 86400000);
    const r = await zoom(`/users/me/recordings?page_size=300&from=${ymd(from)}&to=${ymd(to)}`);
    if (!r.ok) { error = true; console.warn("zoom recordings", r.status, JSON.stringify(r.body).slice(0, 200)); break; }
    for (const mt of r.body.meetings ?? []) {
      if (!SERIES[kind].match.test(mt.topic ?? "") || !mt.share_url) continue;
      if (!(mt.recording_files ?? []).some((f: any) => f.file_type === "MP4" && f.status === "completed")) continue;
      const st = await zoom(`/meetings/${uuidPath(mt.uuid)}/recordings/settings`);
      if (!st.ok) { error = true; console.error("zoom recording settings", st.status); continue; }
      if (st.body.share_recording !== "publicly") continue;
      let url = mt.share_url;
      if (mt.recording_play_passcode && !/[?&]pwd=/.test(url)) url += (url.includes("?") ? "&" : "?") + "pwd=" + encodeURIComponent(mt.recording_play_passcode);
      found.push({ title: mt.topic, start: mt.start_time, minutes: mt.duration ?? 0, url });
    }
  }
  const seen = new Set<string>();
  const list = [...found, ...(YOUTUBE[kind] ?? [])]
    .filter((x) => !seen.has(x.start) && seen.add(x.start))
    .sort((a, b) => Date.parse(b.start) - Date.parse(a.start)).slice(0, 12);
  rCache[kind] = { until: Date.now() + 10 * 60000, list, error };
  return rCache[kind];
}

const STD_FIELDS = ["first_name", "last_name", "email", "city", "state", "phone", "country", "zip", "address", "industry", "org", "job_title", "comments"];
const clip = (v: unknown, n = 200) => String(v ?? "").trim().slice(0, n);

export default async (req: Request) => {
  const H = { ...cors(req), "Cache-Control": "no-store" };
  const json = (o: object, status = 200) => Response.json(o, { status, headers: H });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
  const url = new URL(req.url);

  try {
    if (req.method === "GET") {
      const kind = url.searchParams.get("kind") ?? "";
      if (!SERIES[kind]) return json({ ok: false, message: "Unknown webinar." }, 404);
      if (url.searchParams.get("past")) {
        const r = await recordings(kind);
        return json({ ok: true, recordings: r.list, partial: r.error });
      }
      const list = await sessions(kind);
      // An empty list means the widget shows no dates and nobody can sign up: alert, don't wait for someone to notice.
      if (!list.length) await alertEvery(86400_000, `webinar no sessions ${kind}`, `webinar: no upcoming Zoom sessions for "${kind}"`, "The sign-up widget shows no dates. Check the Zoom series is scheduled and its topic still has the series name in it.");
      return json({ ok: true, ...(await questions(kind)), sessions: list });
    }
    if (req.method !== "POST") return json({ ok: false, message: "Method not allowed." }, 405);

    const b: any = await req.json().catch(() => ({}));
    // Hidden anti-spam box. Until 14 Dec 2026 a filled box got a silent "ok" with no registration, and browser
    // autofill was filling it for real guests, who were told they were registered when Zoom never heard of them.
    // Now a filled box is logged and answered with an error, so the widget shows the Zoom sign-up link instead.
    // "website" is the old box name (cached widgets); "pdt_hp" is the new one.
    const hp = clip(b.pdt_hp) || clip(b.website);
    if (hp) {
      trap("webinar", { kind: clip(b.kind, 40), box: b.pdt_hp ? "pdt_hp" : "website", len: hp.length, url: /^https?:|\.\w{2,}$/i.test(hp) });
      return json({ ok: false, message: "Please try again, or sign up on the Zoom page instead." }, 400);
    }
    const kind = clip(b.kind, 40);
    if (!SERIES[kind]) return json({ ok: false, message: "Unknown webinar." }, 400);

    const list = await sessions(kind);
    let pick = list.find((x) => x.id === clip(b.session, 60));
    if (!pick && /^\d{4}-\d{2}-\d{2}$/.test(clip(b.date, 10))) { // older cached widgets send a date
      pick = list.find((x) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date(x.start)) === b.date);
    }
    if (!pick) {
      console.warn("webinar no session", JSON.stringify({ kind, session: clip(b.session, 60), listed: list.length }));
      return json({ ok: false, message: "Please pick one of the listed sessions." }, 400);
    }
    const [meeting, occ] = pick.id.split(":");

    const q = await questions(kind);
    const reg: Record<string, unknown> = {};
    const missing: string[] = [];
    for (const f of ["first_name", "email", ...q.questions.map((x) => x.field_name)]) {
      if (!STD_FIELDS.includes(f)) continue;
      const v = clip(b[f]);
      if (v) reg[f] = v;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(reg.email ?? ""))) return json({ ok: false, message: "Please enter a valid email address." }, 400);
    if (!reg.first_name) missing.push("first name");
    for (const x of q.questions) if (x.required && STD_FIELDS.includes(x.field_name) && !reg[x.field_name]) missing.push(x.field_name.replace("_", " "));
    const answers = b.answers && typeof b.answers === "object" ? b.answers : {};
    const custom: { title: string; value: string }[] = [];
    for (const x of q.custom_questions) {
      let v = clip(answers[x.title], 300);
      if (v && x.answers?.length && !x.answers.includes(v)) v = "";
      if (v) custom.push({ title: x.title, value: v });
      else if (x.required) missing.push(x.title.toLowerCase());
    }
    if (missing.length) return json({ ok: false, message: "Please fill in: " + missing.join(", ") + "." }, 400);
    // Send Zoom only the questions this meeting has; keep any other answer in the log so it isn't lost.
    const own = await questions(kind, Number(meeting));
    const known = custom.filter((c) => own.custom_questions.some((x) => x.title === c.title));
    const extra = custom.filter((c) => !known.includes(c));
    if (extra.length) console.log("webinar answers Zoom has no question for", JSON.stringify({ session: pick.id, email: reg.email, extra }));
    if (known.length) reg.custom_questions = known;

    const r = await zoom(`/meetings/${meeting}/registrants${occ ? `?occurrence_ids=${occ}` : ""}`, { method: "POST", body: JSON.stringify(reg) });
    if (!r.ok) {
      // The guest sees an error and the Zoom link; the alert lets Mike register them by hand if they don't.
      await alertEvery(86400_000, `webinar refused ${String(reg.email ?? "").toLowerCase()}`, `webinar: Zoom refused a ${kind} registration`, `session ${pick.id}, Zoom ${r.status}`, JSON.stringify(r.body).slice(0, 300), `guest ${String(reg.first_name ?? "")} <${String(reg.email ?? "")}>`);
      return json({ ok: false, message: "Zoom couldn't take that registration just now." }, 502);
    }
    const isTest = /^tourcwe\+/i.test(String(reg.email));
    ok("webinar", { kind, session: pick.id, test: isTest });
    // Weekly test sign-ups (tourcwe+...@gmail.com) are cancelled again by webinar-test-cleanup once Zoom's email has had
    // time to arrive, so test people never pile up on the real sessions.
    if (isTest && r.body.registrant_id) {
      await getStore("webinar-tests").setJSON(String(r.body.registrant_id), { meeting, occ, id: r.body.registrant_id, email: reg.email, at: Date.now() })
        .catch((e) => problem("webinar: could not note a test sign-up for clean-up", e));
    }
    // Zoom emails hello@ about sign-ups for the main series only; for an added date (like Dec 29, 2026) the site tells Mike itself.
    if (!isTest && Number(meeting) !== SERIES[kind].fallback) {
      const day = new Date(pick.start).toLocaleString("en-US", { timeZone: "America/Chicago", weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
      await notice(`Zoom sign-up: Info Session, ${day} Central`,
        `${[reg.first_name, reg.last_name].filter(Boolean).join(" ")} <${reg.email}> signed up for ${day} Central.`);
    }
    return json({ ok: true, start_time: pick.start, join_url: r.body.join_url ?? null });
  } catch (e) {
    await problem(`webinar: ${req.method} failed`, e);
    return json({ ok: false, message: "Registration is unavailable just now." }, 500);
  }
};

export const config: Config = { path: "/api/webinar" };
