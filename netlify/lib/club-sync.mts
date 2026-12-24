/**
 * What moving a club's card on Trello (Club Pipeline) does here. Moved from the Mac mini's 15-minute job
 * (pickle-ops clubs/clubs.py sync) on Mike's go, 24 Dec 2026: "I want this entirely operable from the cloud asap".
 *
 *   Card in Declined              → the club's link comes down and its address and code are free again.
 *   Signed up, email confirmed    → its kit page is linked on the card once, as soon as the kit exists.
 *
 * Copies of kits are no longer saved to Drive (same go). Nothing is ever emailed from here. A card moved back out of
 * Declined doesn't bring the club back: it signs up again.
 */
import { listClubs, getClub, putClub, declineClub } from "./clubs.mts";
import { problem } from "./problem.mts";

const DECLINED_LIST = "6adae730acb4740ad2898f4f"; // Club Pipeline → Declined
const KIT = "https://kit.pickle.tours";
export const KIT_LINK = "Club kit — page the club sees";

export async function clubSync(ctx: any, key: string, token: string) {
  const auth = `key=${key}&token=${token}`;
  const t = (path: string, init: RequestInit = {}) =>
    fetch(`https://api.trello.com/1/${path}${path.includes("?") ? "&" : "?"}${auth}`, { ...init, signal: AbortSignal.timeout(15000) });
  const out = { declined: [] as string[], linked: [] as string[] };

  // An error here must never look like "no cards", or like "every card".
  const r = await t(`lists/${DECLINED_LIST}/cards?filter=all&fields=id`);
  if (!r.ok) throw new Error(`Trello answered ${r.status} for the Declined list`);
  const cards = await r.json();
  if (!Array.isArray(cards)) throw new Error("Trello sent something that isn't a list of cards");
  const declined = new Set(cards.map((c: any) => c.id));

  for (const c of await listClubs(ctx)) {
    if (!c.trello_card_id || c.status === "declined") continue;
    try {
      if (declined.has(c.trello_card_id)) {
        await declineClub(ctx, c.token);
        out.declined.push(c.club_name);
        continue;
      }
      const reg = c.registration as any;
      if (c.status === "active" && reg?.email_confirmed_at && !c.meta?.kit_linked && !c.meta?.kit_page_linked) {
        const page = `${KIT}/${reg.code}`;
        const k = await fetch(page, { signal: AbortSignal.timeout(15000) });
        if (k.status !== 200) continue; // not made yet; look again next time
        const a = await t(`cards/${c.trello_card_id}/attachments?name=${encodeURIComponent(KIT_LINK)}&url=${encodeURIComponent(page)}`, { method: "POST" });
        if (!a.ok) throw new Error(`Trello answered ${a.status} when linking the kit`);
        const now = await getClub(ctx, c.token);
        if (now) { now.meta = { ...(now.meta ?? {}), kit_page_linked: new Date().toISOString() }; await putClub(ctx, now); }
        out.linked.push(c.club_name);
      }
    } catch (e) { await problem(`club-sync: ${c.club_name}`, e); }
  }
  return out;
}
