import type { Config } from "@netlify/functions";

/**
 * Tuesday webinar sign-up, used by the widget at pickle.tours/webinars/widget.js so guests register
 * without leaving our sites (Mike, 1 Dec 2026).
 *   GET  /api/webinar?kind=clubs   the series' registration questions, read live from Zoom
 *   POST /api/webinar              registers one person for one Tuesday; Zoom emails the join link
 * Zoom keys: Server-to-Server OAuth app "Pickle Dot Tours site", 1Password item "Zoom Signup Embed API"
 * (vault RaconTours), stored here as ZOOM_ACCOUNT_ID / ZOOM_CLIENT_ID / ZOOM_CLIENT_SECRET.
 * The app has registrant scopes only (no meeting read), so meeting numbers and start times live here.
 */

const SERIES: Record<string, { meeting: number; start: string }> = {
  "clubs": { meeting: 79841335118, start: "11:00" },
  "advisors": { meeting: 76697072756, start: "12:30" },
  "info-session": { meeting: 83267233703, start: "14:00" },
};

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

let token: { value: string; until: number } | null = null;

async function zoomToken(): Promise<string> {
  if (token && token.until > Date.now()) return token.value;
  const id = Netlify.env.get("ZOOM_CLIENT_ID"), secret = Netlify.env.get("ZOOM_CLIENT_SECRET"), acct = Netlify.env.get("ZOOM_ACCOUNT_ID");
  if (!id || !secret || !acct) throw new Error("Zoom keys not set");
  const res = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(acct)}`, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(`${id}:${secret}`) },
  });
  if (!res.ok) throw new Error(`Zoom token ${res.status} ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  token = { value: j.access_token, until: Date.now() + (j.expires_in - 120) * 1000 };
  return token.value;
}

async function zoom(path: string, init: RequestInit = {}) {
  const res = await fetch("https://api.zoom.us/v2" + path, {
    ...init,
    headers: { Authorization: "Bearer " + (await zoomToken()), "Content-Type": "application/json" },
  });
  const text = await res.text();
  let body: any = {};
  try { body = text ? JSON.parse(text) : {}; } catch { body = { message: text }; }
  return { ok: res.ok, status: res.status, body };
}

type Questions = { questions: { field_name: string; required: boolean }[]; custom_questions: { title: string; type: string; required: boolean; answers: string[] }[] };
const qCache: Record<string, { q: Questions; until: number }> = {};

async function questions(kind: string): Promise<Questions> {
  const c = qCache[kind];
  if (c && c.until > Date.now()) return c.q;
  const r = await zoom(`/meetings/${SERIES[kind].meeting}/registrants/questions`);
  if (!r.ok) throw new Error(`Zoom questions ${r.status} ${JSON.stringify(r.body).slice(0, 200)}`);
  const q = { questions: r.body.questions ?? [], custom_questions: r.body.custom_questions ?? [] };
  qCache[kind] = { q, until: Date.now() + 10 * 60000 };
  return q;
}

/** The UTC instant of a Chicago wall-clock time (handles CST and CDT). */
function chicagoInstant(date: string, hhmm: string): number | null {
  for (const off of ["-06:00", "-05:00"]) {
    const t = Date.parse(`${date}T${hhmm}:00${off}`);
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(t));
    const g = (k: string) => parts.find((p) => p.type === k)?.value;
    if (`${g("year")}-${g("month")}-${g("day")}` === date && `${g("hour")}:${g("minute")}` === hhmm) return t;
  }
  return null;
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
      return json({ ok: true, ...(await questions(kind)) });
    }
    if (req.method !== "POST") return json({ ok: false, message: "Method not allowed." }, 405);

    const b: any = await req.json().catch(() => ({}));
    if (b.website) return json({ ok: true, start_time: null }); // honeypot: bots fill every field
    const kind = clip(b.kind, 40);
    const s = SERIES[kind];
    if (!s) return json({ ok: false, message: "Unknown webinar." }, 400);

    const date = clip(b.date, 10);
    const at = /^\d{4}-\d{2}-\d{2}$/.test(date) ? chicagoInstant(date, s.start) : null;
    if (!at || new Date(at).getUTCDay() !== 2 || at < Date.now() - 15 * 60000 || at > Date.now() + 200 * 86400000) {
      return json({ ok: false, message: "Please pick one of the listed Tuesdays." }, 400);
    }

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
    if (custom.length) reg.custom_questions = custom;

    const r = await zoom(`/meetings/${s.meeting}/registrants?occurrence_ids=${at}`, { method: "POST", body: JSON.stringify(reg) });
    if (!r.ok) {
      console.error("zoom register", kind, date, r.status, JSON.stringify(r.body).slice(0, 300));
      return json({ ok: false, message: "Zoom couldn't take that registration just now." }, 502);
    }
    return json({ ok: true, start_time: new Date(at).toISOString(), join_url: r.body.join_url ?? null });
  } catch (e) {
    console.error("webinar", e);
    return json({ ok: false, message: "Registration is unavailable just now." }, 500);
  }
};

export const config: Config = { path: "/api/webinar" };
