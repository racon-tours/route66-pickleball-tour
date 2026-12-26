import type { Context, Config } from "@netlify/functions";
import { listClubs, getClub, putClub, isProduction } from "../lib/clubs.mts";
import { problem } from "../lib/problem.mts";

/**
 * MailerLite webhook (subscriber.activated / subscriber.updated): when a registered club confirms its
 * email (double opt-in), comment on the club's Trello card so Mike knows the kit email will reach them.
 *
 * No shared secret: the payload is only a hint. We look the email up in MailerLite with our own key and
 * act only if MailerLite itself says the subscriber is active, so a forged call can't post a false comment.
 * Each club is marked once (registration.email_confirmed_at), so repeat calls do nothing.
 */
const ML = "https://connect.mailerlite.com/api";

export default async (req: Request, ctx: Context) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const body = await req.json().catch(() => null) as any;
  const items: any[] = Array.isArray(body?.events) ? body.events : [body];
  const emails = [...new Set(items.map((e) => String(e?.data?.email ?? e?.email ?? "").trim().toLowerCase()).filter(Boolean))].slice(0, 20);
  if (!emails.length) return new Response("ok");

  const clubs = await listClubs(ctx);
  const key = Netlify.env.get("MAILERLITE_API_KEY");
  const tk = Netlify.env.get("TRELLO_KEY"), tt = Netlify.env.get("TRELLO_TOKEN");
  for (const email of emails) {
    const rec = clubs.find((c) => c.registration && (c.registration.signer_email ?? c.contact_email ?? "").toLowerCase() === email
      && !(c.registration as any).email_confirmed_at && c.status !== "declined");
    if (!rec || !key) continue;
    const r = await fetch(`${ML}/subscribers/${encodeURIComponent(email)}`, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
    if (!r.ok) continue;
    const sub = (await r.json()).data;
    if (sub?.status !== "active") continue;
    // Now that they're confirmed (active), fill in the rest; updating an active subscriber sends no second confirm email.
    await fetch(`${ML}/subscribers`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email, fields: { company: rec.club_name, phone: rec.phone ?? "", referral_club: rec.registration!.code } }) })
      .catch((e) => problem("club-ml-hook: fields", e));
    const now = new Date().toISOString();
    const cur = (await getClub(ctx, rec.token)) ?? rec; // read again: work.pickle.tours may have just added the card
    (cur.registration as any).email_confirmed_at = now;
    await putClub(ctx, cur);
    if (cur.trello_card_id && tk && tt && isProduction(ctx)) {
      const q = new URLSearchParams({ key: tk, token: tt, text: `✅ Email confirmed (${now.slice(0, 16).replace("T", " ")} UTC). The flyer and email graphic now go to ${email} by MailerLite as soon as the kit is made; nothing to do here.` });
      await fetch(`https://api.trello.com/1/cards/${cur.trello_card_id}/actions/comments?${q}`, { method: "POST" })
        .catch((e) => problem("club-ml-hook: Trello", e));
    }
  }
  return new Response("ok");
};

export const config: Config = { path: "/api/club-ml-hook" };
