import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { problem, trap, ok } from "../lib/problem.mts";

/**
 * Creator Referral Agreement sign form on pickle.tours/creator-terms (served there at /api/creator-agree
 * by a 200 rewrite). Mike, 23 Dec 2026: "can we send her a link to agree or e-sign".
 *
 * Checks Cloudflare Turnstile, keeps a signed record in the "creator-agreements" blob store (who, what
 * version, typed signature, time, IP, browser, and a hash of the page they agreed to), then emails the
 * record to the creator and to mike@pickle.tours (CREATOR_SIGN_TO overrides) through Resend.
 *
 * Env vars: TURNSTILE_SECRET, RESEND_API_KEY (both already set for the contact form).
 */
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function sha256(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

export default async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await req.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "That didn't go through. Please try again." }, 400);
  const s = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);

  if (s("bot-field")) { trap("creator-agree"); return json({ ok: true }); }

  const r = {
    version: s("version", 20),
    name: s("name", 120), business: s("business", 160), handle: s("handle", 80),
    code: s("code", 20).toUpperCase(), channels: s("channels", 300),
    email: s("email").toLowerCase(), address: s("address", 300), city: s("city", 100), state: s("state", 40),
    signature: s("signature", 120), agree: s("agree", 5),
    tiktok: s("h_tiktok", 80), youtube: s("h_youtube", 80), facebook: s("h_facebook", 120), x: s("h_x", 80),
    threads: s("h_threads", 80), pinterest: s("h_pinterest", 80), linkedin: s("h_linkedin", 120),
  };
  const handles: [string, string][] = [["Instagram", r.handle], ["TikTok", r.tiktok], ["YouTube", r.youtube], ["Facebook", r.facebook],
    ["X", r.x], ["Threads", r.threads], ["Pinterest", r.pinterest], ["LinkedIn", r.linkedin], ["Elsewhere", r.channels]];
  const missing = !r.name || !r.handle || !r.code || !r.address || !r.city || !r.state || !r.signature;
  if (missing || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) return json({ ok: false, error: "Please fill in every required box." }, 400);
  if (r.agree !== "yes") return json({ ok: false, error: "Please tick the box to agree." }, 400);
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z]/g, "");
  if (norm(r.signature) !== norm(r.name)) return json({ ok: false, error: "Please type your full legal name as your signature, the same as in the first box." }, 400);

  const secret = Netlify.env.get("TURNSTILE_SECRET"), rk = Netlify.env.get("RESEND_API_KEY");
  if (!secret || !rk) {
    await problem("creator-agree: TURNSTILE_SECRET or RESEND_API_KEY not set");
    return json({ ok: false, error: "The form is down for a moment. Please email mike@pickle.tours." }, 500);
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-nf-client-connection-ip") || "";
  const vbody = new FormData();
  vbody.append("secret", secret);
  vbody.append("response", s("cf-turnstile-response", 2048));
  if (ip) vbody.append("remoteip", ip);
  const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: vbody })
    .then((x) => x.json()).catch(() => ({ success: false }));
  if (!v.success) return json({ ok: false, error: "The spam check didn't pass. Please try again." }, 400);

  // Fingerprint the exact terms they saw.
  const pageUrl = "https://pickle.tours/creator-terms";
  const page = await fetch(pageUrl).then((x) => (x.ok ? x.text() : "")).catch(() => "");
  const termsHash = page ? await sha256(page) : "unavailable";
  const at = new Date().toISOString();
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 300);
  const rec = { ...r, at, ip, ua, page: pageUrl, termsHash };
  const id = `${r.code}-${at.replace(/[:.]/g, "")}`;
  try { await getStore("creator-agreements").setJSON(id, rec); }
  catch (e) { await problem("creator-agree: blob store", String(e)); }

  const atCT = new Date(at).toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "long", timeStyle: "short" }) + " Central";
  const lines = [
    `Creator Referral Agreement, version ${r.version}, agreed online at ${pageUrl}`,
    ``,
    `Creator: ${r.name}${r.business ? ` (${r.business})` : ""}`,
    `Accounts covered:`,
    ...handles.filter(([, v]) => v).map(([k, v]) => `  ${k}: ${v}`),
    `Code: ${r.code}`,
    `Email: ${r.email}`,
    `Address: ${r.address}, ${r.city}, ${r.state}`,
    `Typed signature: ${r.signature}`,
    `Agreed: ${atCT} (${at})`,
    `From IP ${ip || "unknown"} · ${ua || "unknown browser"}`,
    `Terms fingerprint (SHA-256 of the page): ${termsHash}`,
    `Record id: ${id}`,
    ``,
    `Pickle Dot Tours is Nichols & Company dba Pickle Dot Tours, 4303 McPherson Ave, St. Louis, MO 63108.`,
    `Questions: mike@pickle.tours · 1-888-774-DINK`,
  ].join("\n");

  const send = (to: string[], subject: string, intro: string) =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Pickle Dot Tours <noreply@pickle.tours>", to, reply_to: "Mike Nichols <mike@pickle.tours>",
        subject, text: `${intro}\n\n${lines}\n`,
      }),
    }).catch(() => null);

  const mine = await send([Netlify.env.get("CREATOR_SIGN_TO") || "mike@pickle.tours"],
    `Signed: Creator Referral Agreement — ${r.name} (${r.code})`, `${r.name} agreed to the Creator Referral Agreement online.`);
  const theirs = await send([r.email], "Your signed Creator Referral Agreement — Pickle Dot Tours",
    `Thank you, ${r.name.split(" ")[0]}. This is your copy of what you agreed to. The full terms stay at ${pageUrl}. Once someone books with your code, we'll send you a W-9 so we're ready to pay your first fee.`);
  if (!mine || !mine.ok || !theirs || !theirs.ok) await problem(`creator-agree: Resend ${mine?.status}/${theirs?.status} for ${id}`);
  ok("creator-agree", r.code);
  return json({ ok: true });
};

export const config: Config = { path: "/api/creator-agree" };
