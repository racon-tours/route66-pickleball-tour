// Pretend clubs against a local copy of the blob store; Trello and the kit site are faked. Run: node --experimental-strip-types --test "tools/tests/*.test.mjs"
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { BlobsServer } from "@netlify/blobs/server";

const srv = new BlobsServer({ directory: mkdtempSync(tmpdir() + "/clubs-"), token: "t" });
const { port } = await srv.start();
globalThis.Netlify = { env: { get: (n) => process.env[n], has: (n) => n in process.env } };
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, token: "t", siteID: "s", deployID: "d" })).toString("base64");
const { putClub, getClub, store, clubBySlug } = await import("../../netlify/lib/clubs.mts");
const { clubSync } = await import("../../netlify/lib/club-sync.mts");
const ctx = { deploy: { context: "production" } };
const real = globalThis.fetch;
let declined = [], trelloDown = false, kits = new Set(), posts = [];
globalThis.fetch = async (u, init = {}) => {
  const url = String(u?.url ?? u);
  if (url.includes("api.trello.com")) {
    if (trelloDown) return new Response("no", { status: 500 });
    if (init.method === "POST") { posts.push(decodeURIComponent(url)); return Response.json({}); }
    return Response.json(declined.map((id) => ({ id })));
  }
  if (url.startsWith("https://kit.")) return new Response("", { status: kits.has(url.split("/").pop()) ? 200 : 404 });
  return real(u, init);
};
async function club(n, slug, extra = {}) {
  const token = n.repeat(24).slice(0, 24), code = slug.toUpperCase() + "500";
  await putClub(ctx, { token, club_name: "Club " + n, status: "active", trello_card_id: "card-" + n, suggested_slug: slug, suggested_code: code, created_at: "",
    registration: { slug, code, ...extra } });
  await store(ctx).set(`slug/${slug}`, token); await store(ctx).set(`code/${code}`, token);
  return token;
}
test("declined card takes only that club down", async () => {
  const a = await club("a", "aaaa"), b = await club("b", "bbbb");
  trelloDown = true;
  await assert.rejects(clubSync(ctx, "k", "t"));
  assert.ok(await clubBySlug(ctx, "aaaa"), "Trello being down changes nothing");
  trelloDown = false; declined = ["card-a"];
  assert.deepEqual((await clubSync(ctx, "k", "t")).declined, ["Club a"]);
  assert.equal(await clubBySlug(ctx, "aaaa"), null);
  assert.equal(await store(ctx).get("code/AAAA500"), null);
  assert.equal((await getClub(ctx, a)).status, "declined");
  assert.equal((await clubBySlug(ctx, "bbbb")).token, b);
  assert.deepEqual((await clubSync(ctx, "k", "t")).declined, [], "done once");
});
test("a name taken over by another club is left alone", async () => {
  await club("c", "cccc"); await store(ctx).set("slug/cccc", "someone-else");
  declined = ["card-c"]; await clubSync(ctx, "k", "t");
  assert.equal(await store(ctx).get("slug/cccc"), "someone-else");
});
test("kit page linked once, after confirming and once made", async () => {
  await club("d", "dddd", { email_confirmed_at: "x" }); declined = [];
  assert.deepEqual((await clubSync(ctx, "k", "t")).linked, []);
  kits.add("DDDD500");
  assert.deepEqual((await clubSync(ctx, "k", "t")).linked, ["Club d"]);
  assert.deepEqual((await clubSync(ctx, "k", "t")).linked, []);
  assert.equal(posts.length, 1); assert.match(posts[0], /card-d\/attachments.*kit\.pickle\.tours\/DDDD500/);
});
test.after(() => srv.stop());
