// Pretend Zoom and MailerLite. Run: node --experimental-strip-types --test "tools/tests/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { BlobsServer } from "@netlify/blobs/server";
const srv = new BlobsServer({ directory: mkdtempSync(tmpdir() + "/wf-"), token: "t" });
const { port } = await srv.start();
globalThis.Netlify = { env: { get: (n) => process.env[n], has: (n) => n in process.env } };
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, token: "t", siteID: "s", deployID: "d" })).toString("base64");
Object.assign(process.env, { ZOOM_CLIENT_ID: "a", ZOOM_CLIENT_SECRET: "b", ZOOM_ACCOUNT_ID: "c", MAILERLITE_API_KEY: "k", WEBINAR_FOLLOWUP_GROUP_ID: "G" });
const { webinarFollowup } = await import("../../netlify/lib/webinar-followup.mts");
const real = globalThis.fetch, now = Date.parse("2027-01-06T01:00:00Z"); // Tue 5 Jan, 7pm Central
let calls = 0, posts = [], down = false;
const occ = (occurrence_id, start_time, status = "available") => ({ occurrence_id, start_time, duration: 30, status });
globalThis.fetch = async (u, init = {}) => {
  const url = String(u?.url ?? u);
  if (url.includes("localhost")) return real(u, init);
  calls++;
  if (url.includes("oauth/token")) return Response.json({ access_token: "t", expires_in: 3600 });
  if (url.includes("/users/me/meetings")) return Response.json({ meetings: [{ id: 83267233703, topic: "Route 66 Info Session" }, { id: 9, topic: "Clubs" }] });
  if (url.includes("/registrants")) {
    assert.match(url, /occurrence_id=today&?/);
    return url.includes("next_page_token") ? Response.json({ registrants: [{ email: "two@example.com", first_name: "Two" }] })
      : Response.json({ next_page_token: "n", registrants: [{ email: "One@example.com", first_name: "One" }, { email: "booked@example.com" }, { email: "tourcwe+x@gmail.com" }] });
  }
  if (url.includes("/meetings/83267233703")) return Response.json({ occurrences: [occ("old", "2026-12-29T20:00:00Z"), occ("gone", "2027-01-05T20:00:00Z", "deleted"), occ("today", "2027-01-05T20:00:00Z"), occ("next", "2027-01-12T20:00:00Z")] });
  if (url.endsWith("/subscribers") && init.method === "POST") { if (down) return new Response("no", { status: 500 }); posts.push(JSON.parse(init.body)); return Response.json({}); }
  if (url.includes("/subscribers/booked")) return Response.json({ data: { groups: [{ id: "206395851234346749" }] } });
  if (url.includes("/subscribers/")) return new Response("{}", { status: 404 });
  throw new Error("unexpected " + url);
};
test("off, or not the live site: reads and sends nothing", async () => {
  await webinarFollowup(now); process.env.WEBINAR_FOLLOWUP = "on"; await webinarFollowup(now, false); assert.equal(calls, 0);
});
test("a MailerLite failure is tried again next hour", async () => { down = true; assert.equal((await webinarFollowup(now)).failed, 2); down = false; });
test("only today's real sign-ups, once each, never resubscribed", async () => {
  assert.equal((await webinarFollowup(now)).added, 2); assert.equal((await webinarFollowup(now)).added, 0);
  assert.deepEqual(posts, [{ email: "one@example.com", fields: { name: "One" }, groups: ["G"] }, { email: "two@example.com", fields: { name: "Two" }, groups: ["G"] }]);
});
test("too soon after the session: waits", async () => { assert.equal((await webinarFollowup(Date.parse("2027-01-05T22:00:00Z"))).sessions, 0); });
test.after(() => srv.stop());
