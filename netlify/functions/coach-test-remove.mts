import type { Config, Context } from "@netlify/functions";
import { useBase, isLive, SITE } from "../lib/rally.mts";
import { coachStore, coachByMail, forgetCoach, putCoach, isOn } from "../lib/coach.mts";
import { codeOff, releaseCode } from "../lib/coach-code.mts";
import { problem } from "../lib/problem.mts";

/**
 * ONE-OFF, remove afterwards. Removes the pretend coach added on 24 Dec 2026 ("Test Dinkerson"): the code out of
 * WeTravel, then the record, page, photo and code. Stops if anyone has booked with the code.
 */
const EMAIL = "tourcwe+coachtest@gmail.com", CODE = "DINKERSON", DONE = "test/2026-12-24-removed";

export default async (_req: Request, ctx: Context) => {
  useBase(new Request(SITE), ctx);
  if (!isLive()) return;
  const st = coachStore(ctx);
  if (await st.get(DONE)) return;
  await st.set(DONE, new Date().toISOString());
  const c = await coachByMail(ctx, EMAIL);
  if (!c || c.code !== CODE) { console.log("coach test removal: nothing to remove"); return; }
  if (c.seats || c.orders?.length) { await problem(`test coach ${CODE} has bookings, so it wasn't removed`); return; }
  if (isOn(c)) {
    if (!(await codeOff(c))) return; // codeOff already sent the alert
    c.off_at = new Date().toISOString(); await putCoach(ctx, c);
  }
  await releaseCode(c);
  await forgetCoach(ctx, c);
  await st.delete("test/2026-12-24");
  console.log("coach test removal: removed", CODE);
};

export const config: Config = { schedule: "* * * * *" };
