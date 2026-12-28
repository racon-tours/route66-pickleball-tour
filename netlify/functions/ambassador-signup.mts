import { crmCopy } from "../lib/crm-copy.mts";
import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { STATES, BLOCKED_STATES, clientIp } from "../lib/clubs.mts";
import { problem, trap, ok } from "../lib/problem.mts";
import { leaderHookKey } from "../lib/rally-code.mts";
import { approveUrl } from "../lib/ambassador.mts";

/**
 * Ambassador application on pickle.tours/ambassadors, served there at /api/ambassador-signup by a 200 rewrite.
 * Works like the club sign-up (Mike, 23 Dec 2026: "this is not how the club signups work"): one form, one
 * "I agree to the Ambassador Referral Agreement" box (pickle.tours/ambassador-terms), no typed signature.
 *
 *   - the code is pre-filled from the ambassador's main handle and can be changed (Mike, 23 Dec 2026)
 *   - saves the sign-up and the agreement (time, IP, browser, terms version) in the "ambassadors" blob store
 *   - opens a card on 01 - Inbound › Needs Reply with the Ambassador label (Mike, 23 Dec 2026)
 *   - emails Mike, and emails the ambassador a short note with the terms link
 * It's an application (Mike, 24 Dec 2026: "yes let's call it an application process"): the club-kit Worker only checks the
 * code is free and holds it. Nothing is made until Mike presses Approve (ambassador-approve.mts; the link is on the card and in
 * his email). Then the Worker makes the code in WeTravel and emails the ambassador the code and their kit. Florida may apply
 * (Mike, same day: "let them apply").
 *
 * Env: TRELLO_KEY, TRELLO_TOKEN, RESEND_API_KEY (all already set for club sign-ups).
 */
const TERMS_VERSION = "2026-12-24b";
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
    return json({ ok: false, error: "Sorry, we can't accept ambassador applications from Hawaii." }, 400);
  }
  if (!/^[A-Z0-9]{3,12}$/.test(r.code)) return json({ ok: false, error: "Your code needs 3 to 12 letters or numbers." }, 400);
  if (r.agree !== "yes") return json({ ok: false, error: "Please tick the box to agree to the Ambassador Referral Agreement." }, 400);

  // Ask the club-kit Worker whether the code is free, and hold it for them. Nothing is made in WeTravel yet.
  let held = false, live = false;   // live: the first ambassador's hand-made code, already on sale
  const hk = leaderHookKey();
  if (hk) {
    try {
      const w = await fetch("https://kit.pickle.tours/ambassador-code", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${hk}` },
        body: JSON.stringify({ code: r.code, name: r.name, email: r.email, handle: r.mainHandle, apply: true }), signal: AbortSignal.timeout(9000),
      });
      const b = (await w.json().catch(() => null)) as { ok?: boolean; taken?: boolean; live?: boolean } | null;
      live = !!b?.live;
      if (b?.taken) return json({ ok: false, error: `The code ${r.code} is already taken. Please choose another.` }, 400);
      if (b?.ok) held = true;
      else await problem(`ambassador-signup: Worker ${w.status} for ${r.code}`);
    } catch (e) { await problem(`ambassador-signup: Worker for ${r.code}: ${(e as Error).message}`); }
  }

  const at = new Date().toISOString();
  const ip = clientIp(req) ?? "";
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 300);
  const rec = { ...r, terms: { version: TERMS_VERSION, url: "https://pickle.tours/ambassador-terms", agreedAt: at, ip, ua } };
  const id = `${r.code}-${at.replace(/[:.]/g, "")}`;
  let approve = "";
  try { await getStore("ambassadors").setJSON(id, rec); approve = await approveUrl(id); }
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
      // work.pickle.tours finds these cards by the words "**Ambassador sign-up**" at the start (pdt-work src/pipeline.js).
      `**Ambassador sign-up** (application) from [pickle.tours/ambassadors](https://pickle.tours/ambassadors), ${atCT}.`, ``,
      ...details.map((d) => (d.startsWith("  ") ? `- ${d.trim()}` : d)), ``,
      approve
        ? `**Your move:** [Approve ${r.name.replace(/[\[\]]/g, "")}](${approve}). That makes ${r.code} ($500 off per person on every departure) and emails them the code and their kit. Nothing is made until you do. To turn them down, reply to them yourself.`
        : `**Your move:** the Approve link couldn't be made for this one. Ask Claude to set up ${r.code}.`,
      ...(held ? [] : [`I couldn't check that ${r.code} is free; Approve checks again.`]),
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
    `${r.test ? "[TEST] " : ""}Ambassador application: ${r.name} (${r.mainHandle}) — ${r.code}`,
    [...details, "", ...(approve ? [`Approve (makes the code and emails them): ${approve}`, ""] : []), cardUrl ? `Trello card: ${cardUrl}` : "No Trello card (test, or Trello was down).", `Record: ${id}`].join("\n"));
  const first = r.name.split(/\s+/)[0];
  const theirs = await send([r.email], "We've got your application — Pickle Dot Tours ambassadors",
    [`Hi ${first},`, ``,
     `Thanks for applying to be a Route 66 Pickleball Tour ambassador. We look at every application ourselves and we'll email you once we have. ${live ? "" : (held ? `We're holding the code ${r.code} for you in the meantime; it isn't live yet` : `The code you asked for, ${r.code}, isn't live yet`) + ", so please don't share it until you hear from us."}`, ``,
     `Once you're approved, your followers save $500 per person with your code, and you earn $500 for every booking that travels (your own seats don't earn a fee).`, ``,
     `You agreed to the Ambassador Referral Agreement (version ${TERMS_VERSION}) on ${atCT}. You can read it any time at pickle.tours/ambassador-terms.`, ``,
     `Questions? Just reply to this email.`, ``, `Mike Nichols`, `Pickle Dot Tours · 1-888-774-DINK`].join("\n"));
  if (!r.test) await crmCopy("Ambassador", r.name, {
    Business: r.business, Email: r.email, Phone: r.phone, State: STATES[r.state], Accounts: accounts.join("; "), Code: r.code, Stage: "Applied, waiting for Mike's approval",
  });
  if (!mine?.ok || !theirs?.ok) await problem(`ambassador-signup: Resend ${mine?.status}/${theirs?.status} for ${id}`);
  ok("ambassador-signup", { code: r.code });
  return json({ ok: true });
};

export const config: Config = { path: "/api/ambassador-signup" };
