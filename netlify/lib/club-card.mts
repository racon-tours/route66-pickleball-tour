/**
 * Club sign-ups go straight to work.pickle.tours (Mike, 24 Dec 2026, step 3 of running the backend from the cloud).
 *
 *   1. club-signup saves the club here with meta.work = "waiting" and its card title and text, then knocks on work.pickle.tours.
 *   2. work.pickle.tours reads /api/work/clubs, saves the club there, makes or updates its card on Club Pipeline, and posts the
 *      card's id back. It looks again every 10 minutes, so a missed knock only delays it.
 *   3. If work.pickle.tours hasn't picked a sign-up up after 20 minutes, club-sync makes the card from here (makeCard), the way
 *      sign-ups worked before, and Mike is alerted. Once it has, retries are its job, so a club never gets two cards.
 */
import { type ClubRecord, getClub, putClub } from "./clubs.mts";
import { problem } from "./problem.mts";

const KNOCK = "https://work.pickle.tours/api/hook/club-signup";
export const FALLBACK_MINUTES = 20;

/** Tell work.pickle.tours to look now. Carries nothing about the club; a failure is only logged, because it looks anyway. */
export async function knockWork() {
  try {
    const r = await fetch(KNOCK, { method: "POST", signal: AbortSignal.timeout(4000) });
    if (!r.ok) console.warn(`club-signup: work.pickle.tours answered ${r.status}`);
  } catch (e) { console.warn("club-signup: work.pickle.tours didn't answer", String(e)); }
}

/** Sign-ups work.pickle.tours still has something to do on. */
export const waiting = (c: ClubRecord) => c.meta?.work === "waiting" && !!c.registration && c.status !== "declined";

export function forWork(c: ClubRecord) {
  return {
    token: c.token, club_name: c.club_name, title: c.meta!.card_title, desc: c.meta!.card_text, code: c.registration!.code,
    website: c.website ?? "", email: c.contact_email ?? "", created_at: c.created_at, saved: !!c.meta!.work_saved,
    trello_card_id: c.trello_card_id ?? "", confirmed_at: (c.registration as any).email_confirmed_at ?? "",
  };
}

/** What work.pickle.tours reports back: it has the club, and later which card. */
export async function workHas(ctx: any, token: string, card: string): Promise<boolean> {
  const c = await getClub(ctx, token); // read again here, so an email confirmation that just landed isn't overwritten
  if (!c) return false;
  c.meta = { ...(c.meta ?? {}), work_saved: c.meta?.work_saved || new Date().toISOString() };
  if (/^[a-f0-9]{24}$/.test(card)) {
    c.trello_card_id = card;
    c.meta.work = "done";
    delete c.meta.card_title; delete c.meta.card_text;
  }
  await putClub(ctx, c);
  return true;
}

const TRELLO_ACTIVE_LIST = "6adae72f79e9a73bc71cd928"; // Club Pipeline → Registered
const CLUB_PIPELINE_BOARD = "6adae7249e2c77f050ef0bab"; // Club Pipeline board (outreach cards live here)
// Hosts too generic to identify a club by (a Facebook page, a link page, a free site builder).
const GENERIC_HOSTS = /(^|\.)(facebook\.com|fb\.com|instagram\.com|linktr\.ee|google\.com|sites\.google\.com|wixsite\.com|squarespace\.com|godaddysites\.com|weebly\.com|playbypoint\.com|courtreserve\.com|pickleheads\.com|places\.singleplatform\.com)$/i;

/** Mike, 8 Dec 2026: a club that signs up after cold outreach already has a card on Club Pipeline.
 * Find it by website host or contact email so the sign-up lands on that card instead of a duplicate. */
export async function findOutreachCard(tk: string, tt: string, website: string, email: string) {
  let host = "";
  try { host = website ? new URL(website).hostname.replace(/^www\./i, "").toLowerCase() : ""; } catch { host = ""; }
  if (GENERIC_HOSTS.test(host)) host = "";
  const em = (email || "").toLowerCase();
  if (!host && !em) return null;
  const q = new URLSearchParams({ key: tk, token: tt, fields: "name,desc", filter: "open" });
  const r = await fetch(`https://api.trello.com/1/boards/${CLUB_PIPELINE_BOARD}/cards?${q}`);
  if (!r.ok) { await problem(`club-signup: Trello search ${r.status}`); return null; }
  const cards = (await r.json()) as { id: string; name: string; desc: string }[];
  const hostRe = host ? new RegExp(`(^|[^a-z0-9.-])(www\\.)?${host.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9-]|\\.[a-z0-9])`, "i") : null;
  for (const c of cards) {
    const hay = `${c.name}\n${c.desc}`;
    if (/self-signup/.test(hay)) continue; // already a sign-up card
    if ((hostRe && hostRe.test(hay)) || (em && hay.toLowerCase().includes(em))) return c;
  }
  return null;
}

/** The card made from here: only when work.pickle.tours never picked the sign-up up. */
export async function makeCard(ctx: any, club: ClubRecord, tk: string, tt: string) {
  const name = club.meta!.card_title, desc = club.meta!.card_text, code = club.registration!.code;
  const send = async (path: string, method: string, body: unknown) => {
    const r = await fetch(`https://api.trello.com/1/${path}?key=${tk}&token=${tt}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`Trello answered ${r.status} when making the card`);
    return r.json();
  };
  const prior = await findOutreachCard(tk, tt, club.website ?? "", club.contact_email ?? "").catch(() => null);
  let id = prior?.id;
  if (prior) {
    // Reuse the outreach card: sign-up details on top, the outreach notes kept underneath.
    await send(`cards/${prior.id}`, "PUT", { idList: TRELLO_ACTIVE_LIST, pos: "top", name, desc: `${desc}\n\n---\n**Outreach before sign-up (was "${prior.name}"):**\n${prior.desc}`.slice(0, 16000) });
    await send(`cards/${prior.id}/actions/comments`, "POST", { text: `${club.club_name} signed up ${club.created_at.slice(0, 10)} (code ${code}). This outreach card was matched by its website or email and moved here, so there's no second card.` }).catch(() => null);
  } else id = (await send("cards", "POST", { idList: TRELLO_ACTIVE_LIST, pos: "top", name, desc })).id;
  const c = await getClub(ctx, club.token);
  if (c) { c.trello_card_id = id; await putClub(ctx, c); }
  return id;
}
