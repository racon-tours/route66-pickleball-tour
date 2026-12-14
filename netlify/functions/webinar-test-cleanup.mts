import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { zoom } from "../lib/zoom.mts";
import { problem } from "../lib/problem.mts";

/**
 * Cancels the weekly test sign-ups (Mike, 14 Dec 2026: "test users and deleting the test users after everything's been
 * confirmed"). The webinar function notes every registration made with a tourcwe+...@gmail.com address in the
 * "webinar-tests" blob store; this runs every hour and cancels each one in Zoom once it is at least 2 hours old, which
 * leaves time to check Zoom's confirmation email first. Real guests are never touched: only noted test registrants are.
 */
const WAIT = 2 * 3600_000;

export default async () => {
  const st = getStore("webinar-tests");
  const { blobs } = await st.list();
  for (const b of blobs) {
    const t = (await st.get(b.key, { type: "json" })) as { meeting: string; occ: string; id: string; email: string; at: number } | null;
    if (!t) { await st.delete(b.key); continue; }
    if (Date.now() - t.at < WAIT) continue;
    if (!/^tourcwe\+/i.test(t.email)) { await st.delete(b.key); continue; } // never cancel anyone but a test address
    const r = await zoom(`/meetings/${t.meeting}/registrants/status${t.occ ? `?occurrence_id=${t.occ}` : ""}`, {
      method: "PUT",
      body: JSON.stringify({ action: "cancel", registrants: [{ id: t.id, email: t.email }] }),
    });
    if (r.ok || r.status === 404) {
      console.log("webinar test cancelled", JSON.stringify({ meeting: t.meeting, occ: t.occ }));
      await st.delete(b.key);
    } else {
      await problem("webinar-test-cleanup: Zoom would not cancel a test sign-up", `Zoom ${r.status}`, JSON.stringify(r.body).slice(0, 300));
    }
  }
};

export const config: Config = { schedule: "@hourly" };
