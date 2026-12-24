import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { STATES, esc } from "../lib/clubs.mts";
import { problem, ok } from "../lib/problem.mts";
import { leaderHookKey } from "../lib/rally-code.mts";
import { approveOk } from "../lib/ambassador.mts";

/**
 * Mike's Approve page for one ambassador application (Mike, 24 Dec 2026). The signed link is on the application's Trello
 * card and in his email. Opening it only shows the application, so a link preview can't approve anyone; pressing the
 * button makes the code through the club-kit Worker, which then emails the ambassador (code and kit) and Mike.
 */
type Rec = { name: string; business?: string; email: string; phone: string; state: string; code: string; main: string; mainHandle: string;
  handles?: Record<string, string>; elsewhere?: string; approvedAt?: string };

const page = (body: string, status = 200) => new Response(
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Ambassador application</title>
<style>body{margin:0;background:#F7F5EE;color:#14211F;font:18px/1.6 system-ui,sans-serif}main{max-width:36rem;margin:0 auto;padding:2rem 1rem}h1{color:#04421D;line-height:1.2}dt{font-weight:700}dd{margin:0 0 .7rem;overflow-wrap:anywhere}button{background:#04421D;color:#E7FB20;border:0;border-radius:6px;padding:1rem 1.6rem;font:700 1.1rem system-ui,sans-serif;cursor:pointer}</style></head><body><main>${body}</main></body></html>`,
  { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex, nofollow" } });

export default async (req: Request) => {
  const u = new URL(req.url), id = u.searchParams.get("id") || "", k = u.searchParams.get("k") || "";
  if (!(await approveOk(id, k))) return page("<h1>This link doesn't work</h1><p>Open it again from the Trello card.</p>", 403);
  const store = getStore({ name: "ambassadors", consistency: "strong" });
  const r = (await store.get(id, { type: "json" }).catch(() => null)) as Rec | null;
  if (!r) return page("<h1>Application not found</h1>", 404);
  const done = `<h1>${esc(r.name)} is approved</h1><p>Their code is <b>${esc(r.code)}</b>. They get an email with the code and their kit once it's live, and so do you. That usually takes a minute or two.</p>`;
  if (r.approvedAt) return page(done);

  if (req.method === "POST") {
    try {
      const w = await fetch("https://kit.pickle.tours/ambassador-code", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${leaderHookKey()}` },
        body: JSON.stringify({ code: r.code, name: r.name, email: r.email, handle: r.mainHandle }), signal: AbortSignal.timeout(9000),
      });
      const b = (await w.json().catch(() => null)) as { ok?: boolean; taken?: boolean } | null;
      if (b?.taken) return page(`<h1>${esc(r.code)} is already in use</h1><p>Nothing was made. Ask ${esc(r.name)} to apply again with another code: ${esc(r.email)}</p>`, 409);
      if (!b?.ok) throw new Error(`Worker ${w.status}`);
    } catch (e) {
      await problem(`ambassador-approve: ${r.code}: ${(e as Error).message}`);
      return page("<h1>That didn't go through</h1><p>Go back and press Approve again in a minute.</p>", 502);
    }
    try { await store.setJSON(id, { ...r, approvedAt: new Date().toISOString() }); }
    catch (e) { await problem("ambassador-approve: blob store", String(e)); }
    ok("ambassador-approve", { code: r.code });
    return page(done);
  }
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  const row = (t: string, v?: string) => (v ? `<dt>${esc(t)}</dt><dd>${esc(v)}</dd>` : "");
  return page(`<h1>Approve ${esc(r.name)}?</h1><dl>${row("Business", r.business)}${row(`Main account (${r.main})`, r.mainHandle)}${
    Object.entries(r.handles || {}).filter(([p]) => p !== r.main).map(([p, v]) => row(p, v)).join("")}${row("Elsewhere", r.elsewhere)}${
    row("State", STATES[r.state])}${row("Email", r.email)}${row("Phone", r.phone)}${row("Code", r.code)}</dl>
<form method="POST"><button type="submit">Approve and make the code</button></form>
<p>This puts ${esc(r.code)} on every 2027 departure at $500 off per person, and emails ${esc(r.name)} the code and kit. To turn them down, close this page and reply to them yourself.</p>`);
};

export const config: Config = { path: "/api/ambassador-approve" };
