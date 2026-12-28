// A pretend club through the real sign-up function; MailerLite, Resend, Trello and work.pickle.tours are faked. Run: npx tsx --test "tools/tests/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { BlobsServer } from "@netlify/blobs/server";

const srv = new BlobsServer({ directory: mkdtempSync(tmpdir() + "/signup-"), token: "t" });
const { port } = await srv.start();
globalThis.Netlify = { env: { get: (n) => process.env[n], has: (n) => n in process.env } };
const KEY = "k".repeat(64);
Object.assign(process.env, { CLUB_REGISTRATION_OPEN: "true", RESEND_API_KEY: "r", MAILERLITE_API_KEY: "m", TRELLO_KEY: "k", TRELLO_TOKEN: "t", WORK_ADMIN_KEY_SHA256: createHash("sha256").update(KEY).digest("hex"),
  NETLIFY_BLOBS_CONTEXT: Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, token: "t", siteID: "s", deployID: "d" })).toString("base64") });
const signup = (await import("../../netlify/functions/club-signup.mts")).default;
const work = (await import("../../netlify/functions/work-clubs.mts")).default;
const hook = (await import("../../netlify/functions/club-ml-hook.mts")).default;
const { clubSync } = await import("../../netlify/lib/club-sync.mts");
const { listClubs, putClub, clubBySlug } = await import("../../netlify/lib/clubs.mts");
const ctx = { deploy: { context: "production" } };
const real = globalThis.fetch;
const S = { workDown: false, knocks: 0, mails: [], trello: [], cards: [] };
globalThis.fetch = async (u, init = {}) => {
  const url = String(u?.url ?? u);
  if (url.startsWith("https://work.")) { S.knocks++; if (S.workDown) throw new Error("away"); return Response.json({ ok: true }); }
  if (url.includes("mailerlite")) return Response.json({ success: true, data: { status: "active" } });
  if (url.includes("resend")) { S.mails.push(JSON.parse(init.body)); return Response.json({}); }
  if (url.includes("api.trello.com")) {
    if (init.method) { S.trello.push([init.method, url.split("?")[0], init.body ? JSON.parse(init.body) : null]); return Response.json({ id: "a".repeat(24) }); }
    return Response.json(url.includes("/lists/") ? [] : S.cards);
  }
  if (url.startsWith("https://kit.")) return new Response("", { status: 404 });
  return real(u, init);
};
const send = (o = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ club_name: "Lake Club", short: "lake", contact_name: "Jay", contact_title: "GM", email: "gm@lake.example", phone: "314-555-0100", website: "lake.example", state: "MO", plan: "referral", agree: "yes", from: "pickle.tours", ...o })) f.set(k, v);
  return signup(new Request("https://route66pickleballtour.com/api/club-signup", { method: "POST", body: f }), ctx);
};
const ask = (body, key = KEY) => work(new Request("https://route66pickleballtour.com/api/work/clubs", { method: body ? "POST" : "GET", headers: { "x-work-key": key, "x-work-who": "Mike" }, body: body && JSON.stringify(body) }), ctx);
const age = async (min) => { for (const c of await listClubs(ctx)) { c.created_at = new Date(Date.now() - min * 60e3).toISOString(); await putClub(ctx, c); } };

test("sign-up: same thank-you page, link live, Mike emailed, knock sent, no card made here", async () => {
  const r = await send();
  assert.equal(r.status, 303); assert.equal(r.headers.get("location"), "https://pickle.tours/clubs-thanks?code=LAKE500&plan=referral");
  assert.ok(await clubBySlug(ctx, "lake")); assert.equal(S.knocks, 1); assert.equal(S.trello.length, 0);
  assert.equal(S.mails.length, 2); assert.match(S.mails[0].subject, /^New club affiliate: Lake Club \(LAKE500\)/);
  assert.deepEqual(S.mails[1].to, ["pickle.dot.tours@gmail.com"]); assert.match(S.mails[1].text, /^FOR MARBLISM: NEW SIGN-UP\nType: Club\nName: Lake Club\n/); assert.doesNotMatch(S.mails[1].text, /https?:\/\/(route66|work)/);
});
test("only work.pickle.tours can read sign-ups; it gets the card, reports back, and the club leaves the list", async () => {
  assert.equal((await ask(null, "x".repeat(64))).status, 404);
  const [c] = (await (await ask()).json()).clubs;
  assert.equal(c.title, "Lake Club — LAKE500"); assert.match(c.desc, /self-signup/); assert.equal(c.saved, false);
  await ask({ token: c.token, saved: true }); await age(60);
  assert.deepEqual((await clubSync(ctx, "k", "t")).carded, [], "work has it, so nothing is made here");
  await hook(new Request("https://x/", { method: "POST", body: JSON.stringify({ data: { email: "gm@lake.example" } }) }), ctx);
  const [d] = (await (await ask()).json()).clubs; assert.equal(d.saved, true); assert.ok(d.confirmed_at);
  await ask({ token: c.token, saved: true, trello_card_id: "b".repeat(24) });
  assert.deepEqual((await (await ask()).json()).clubs, []);
  const [club] = await listClubs(ctx); assert.equal(club.trello_card_id, "b".repeat(24)); assert.ok(club.registration.email_confirmed_at); assert.equal(club.meta.card_text, undefined);
  assert.equal((await ask({ token: "nope" })).status, 404);
});
test("work.pickle.tours away: sign-up still works, and the card is made here after 20 minutes, once", async () => {
  S.workDown = true; S.cards = [{ id: "c".repeat(24), name: "Hill Club — Boise, ID", desc: "hill.example" }];
  assert.equal((await send({ short: "hill", club_name: "Hill Club", website: "https://www.hill.example", email: "a@hill.example" })).status, 303);
  assert.deepEqual((await clubSync(ctx, "k", "t")).carded, []); await age(21);
  assert.deepEqual((await clubSync(ctx, "k", "t")).carded, ["Hill Club"]); assert.deepEqual((await clubSync(ctx, "k", "t")).carded, []);
  const put = S.trello.find((x) => x[0] === "PUT"); assert.match(put[1], /c{24}$/); assert.match(put[2].desc, /self-signup[\s\S]*Outreach before sign-up/);
  const left = (await (await ask()).json()).clubs; assert.equal(left[0].trello_card_id, "c".repeat(24));
});
test.after(() => srv.stop());
