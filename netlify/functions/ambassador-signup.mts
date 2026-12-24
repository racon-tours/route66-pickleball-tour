import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { STATES, BLOCKED_STATES, clientIp } from "../lib/clubs.mts";
import { problem, trap, ok } from "../lib/problem.mts";
import { leaderHookKey } from "../lib/rally-code.mts";

/**
 * Ambassador sign-up on pickle.tours/ambassadors, served there at /api/ambassador-signup by a 200 rewrite.
 * Works like the club sign-up (Mike, 23 Dec 2026: "this is not how the club signups work"): one form, one
 * "I agree to the Ambassador Referral Agreement" box (pickle.tours/ambassador-terms), no typed signature.
 *
 *   - the code is pre-filled from the ambassador's main handle and can be changed (Mike, 23 Dec 2026)
 *   - saves the sign-up and the agreement (time, IP, browser, terms version) in the "ambassadors" blob store
 *   - opens a card on 01 - Inbound › Needs Reply with the Ambassador label (Mike, 23 Dec 2026)
 *   - emails Mike, and emails the ambassador a short note with the terms link
 * The code is made in WeTravel by the club-kit Worker (/ambassador-code), which emails the ambassador when it's live.
 * The ambassador kit ("Who's Coming With Me?" assets) is not built yet; Mike wants to talk it through first.
 *
 * Env: TRELLO_KEY, TRELLO_TOKEN, RESEND_API_KEY (all already set for club sign-ups).
 */
const TERMS_VERSION = "2026-12-23";
const INBOUND_NEEDS_REPLY = "6ab9b0a1ac0636ad79f5d3d0";
const AMBASSADOR_LABEL = "6ab9b09d86c07b36195363d8";
const PLATFORMS: [string, string][] = [
  ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["facebook", "Facebook"],
  ["x", "X"], ["threads", "Threads"], ["pinterest", "Pinterest"], ["linkedin", "LinkedIn"],
];

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export default async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await req.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "That didn't go through. Please try again." }, 400);
  const s = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);
  if (s("bot-field")) { trap("ambassador-signup"); return json({ ok: true }); }

  const main = s("main_platform", 20).toLowerCase();
  const handles: Record<string, string> = {};
  for (const [k] of PLATFORMS) { const v = s(`h_${k}`, 120); if (v) handles[k] = v; }
  const r = {
    name: s("name", 120), business: s("business", 160), email: s("email").toLowerCase(), phone: s("phone", 40),
    state: s("state", 2).toUpperCase(), code: s("code", 20).toUpperCase().replace(/[^A-Z0-9]/g, ""),
    main, mainHandle: s("main_handle", 120), handles, elsewhere: s("elsewhere", 300), agree: s("agree", 5),
    test: false,
  };
  if (!r.name || !r.mainHandle || !r.phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) || !PLATFORMS.some(([k]) => k === main))
    return json({ ok: false, error: "Please fill in every required box." }, 400);
  if (!STATES[r.state]) return json({ ok: false, error: "Please choose your state." }, 400);
  if (BLOCKED_STATES.has(r.state)) {
    await problem(`ambassador-signup: blocked state ${r.state} — ${r.name} <${r.email}> wants to sign up; follow up by hand`);
    return json({ ok: false, error: "Sorry, we can't accept ambassador sign-ups from Hawaii." }, 400);
  }
  // Florida clubs get only the plan with no referral fee (Mike, 18 Dec 2026), and ambassadors have no such plan,
  // so Florida sign-ups are held until Mike decides how they work.
  if (r.state === "FL") {
    await problem(`ambassador-signup: Florida — ${r.name} <${r.email}> (${r.mainHandle}) wants to sign up; follow up by hand`);
    return json({ ok: false, error: "Ambassador sign-ups aren't open in Florida yet. Questions? Email hello@pickle.tours." }, 400);
  }
  if (!/^[A-Z0-9]{3,12}$/.test(r.code)) return json({ ok: false, error: "Your code needs 3 to 12 letters or numbers." }, 400);
  if (r.agree !== "yes") return json({ ok: false, error: "Please tick the box to agree to the Ambassador Referral Agreement." }, 400);

  // Make the code in WeTravel through the club-kit Worker (Mike, 23 Dec 2026: "you need to make the code via API").
  // The Worker answers at once: taken, or reserved and being made (it emails the ambassador when it's live).
  let codeState: "making" | "failed" = "failed";
  const hk = leaderHookKey();
  if (hk) {
    try {
      const w = await fetch("https://kit.pickle.tours/ambassador-code", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${hk}` },
        body: JSON.stringify({ code: r.code, name: r.name, email: r.email, handle: r.mainHandle }), signal: AbortSignal.timeout(9000),
      });
      const b = (await w.json().catch(() => null)) as { ok?: boolean; taken?: boolean } | null;
      if (b?.taken) return json({ ok: false, error: `The code ${r.code} is already taken. Please choose another.` }, 400);
      if (b?.ok) codeState = "making";
      else await problem(`ambassador-signup: Worker ${w.status} for ${r.code}`);
    } catch (e) { await problem(`ambassador-signup: Worker for ${r.code}: ${(e as Error).message}`); }
  }

  const at = new Date().toISOString();
  const ip = clientIp(req) ?? "";
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 300);
  const rec = { ...r, terms: { version: TERMS_VERSION, url: "https://pickle.tours/ambassador-terms", agreedAt: at, ip, ua } };
  const id = `${r.code}-${at.replace(/[:.]/g, "")}`;
  try { await getStore("ambassadors").setJSON(id, rec); }
  catch (e) { await problem("ambassador-signup: blob store", String(e)); }

  const label = (k: string) => PLATFORMS.find(([p]) => p === k)?.[1] ?? k;
  const accounts = [`${label(main)} (main): ${r.mainHandle}`,
    ...Object.entries(handles).filter(([k]) => k !== main).map(([k, v]) => `${label(k)}: ${v}`),
    ...(r.elsewhere ? [`Elsewhere: ${r.elsewhere}`] : [])];
  const atCT = new Date(at).toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "long", timeStyle: "short" }) + " Central";
  const details = [
    `Name: ${r.name}${r.business ? ` (${r.business})` : ""}`,
    `Email: ${r.email} · Phone: ${r.phone} · State: ${STATES[r.state]}`,
    `Code they asked for: ${r.code}`,
    `Accounts:`, ...accounts.map((a) => `  ${a}`),
    `Agreed to the Ambassador Referral Agreement, version ${TERMS_VERSION}, at ${atCT} (${at}) from IP ${ip || "unknown"}`,
  ];

  // Trello: 01 - Inbound › Needs Reply, Ambassador label.
  let cardUrl = "";
  const tk = Netlify.env.get("TRELLO_KEY"), tt = Netlify.env.get("TRELLO_TOKEN");
  if (tk && tt && !r.test) {
    const desc = [
      `**Ambassador sign-up** from [pickle.tours/ambassadors](https://pickle.tours/ambassadors), ${atCT}.`, ``,
      ...details.map((d) => (d.startsWith("  ") ? `- ${d.trim()}` : d)), ``,
      codeState === "making"
        ? `**Code:** ${r.code} is being made in WeTravel automatically ($500 off per person on every departure); the ambassador gets an email when it's live.`
        : `**Next:** the automatic code didn't start. Make ${r.code} in WeTravel ($500 off per person), then confirm it to them.`,
      `Terms: [Ambassador Referral Agreement](https://pickle.tours/ambassador-terms). Record: ${id}`,
    ].join("\n");
    const q = new URLSearchParams({ key: tk, token: tt, idList: INBOUND_NEEDS_REPLY, idLabels: AMBASSADOR_LABEL, pos: "top",
      name: `Ambassador: ${r.name} (${r.mainHandle}) — code ${r.code}`, desc });
    const t = await fetch(`https://api.trello.com/1/cards?${q}`, { method: "POST" }).catch(() => null);
    if (t && t.ok) cardUrl = ((await t.json()) as { shortUrl?: string }).shortUrl ?? "";
    else await problem(`ambassador-signup: Trello ${t?.status} for ${id}`);
  }

  const rk = Netlify.env.get("RESEND_API_KEY");
  const send = (to: string[], subject: string, text: string) => rk
    ? fetch("https://api.resend.com/emails", {
        method: "POST", headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: "Pickle Dot Tours <noreply@pickle.tours>", to, reply_to: "Mike Nichols <mike@pickle.tours>", subject, text }),
      }).catch(() => null)
    : Promise.resolve(null);
  const mine = await send([Netlify.env.get("CLUB_ALERT_TO") || "mike@pickle.tours"],
    `${r.test ? "[TEST] " : ""}New ambassador sign-up: ${r.name} (${r.mainHandle}) — ${r.code}`,
    [...details, "", cardUrl ? `Trello card: ${cardUrl}` : "No Trello card (test, or Trello was down).", `Record: ${id}`].join("\n"));
  const first = r.name.split(/\s+/)[0];
  const theirs = await send([r.email], "You're signed up — Pickle Dot Tours ambassador code",
    [`Hi ${first},`, ``,
     `Thanks for signing up to share the Route 66 Pickleball Tour. We'll confirm your code, ${r.code}, as soon as it's live: your followers save $500 per person with it, and you earn $500 for every booking that travels.`, ``,
     `You agreed to the Ambassador Referral Agreement (version ${TERMS_VERSION}) on ${atCT}. You can read it any time at pickle.tours/ambassador-terms.`, ``,
     `Questions? Just reply to this email.`, ``, `Mike Nichols`, `Pickle Dot Tours · 1-888-774-DINK`].join("\n"));
  if (!mine?.ok || !theirs?.ok) await problem(`ambassador-signup: Resend ${mine?.status}/${theirs?.status} for ${id}`);
  ok("ambassador-signup", { code: r.code });
  return json({ ok: true });
};

export const config: Config = { path: "/api/ambassador-signup" };
