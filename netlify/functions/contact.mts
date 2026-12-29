import type { Config } from "@netlify/functions";
import { problem, trap, ok } from "../lib/problem.mts";

/**
 * Footer contact form on pickle.tours (served there at /api/contact by a 200 rewrite).
 * Checks Cloudflare Turnstile, then emails the note to hello@pickle.tours via Resend,
 * with Reply-To set to the sender. "Email:" repeats the address without angle brackets, because
 * Marblism's mail reader drops anything inside them (Mike, 28 Dec 2026). hello@ also feeds the Customer Support Trello board.
 *
 * Env vars: TURNSTILE_SECRET (required), RESEND_API_KEY (already set), CONTACT_TO (optional).
 */
const wantsJson = (req: Request) => (req.headers.get("accept") ?? "").includes("application/json");

function reply(req: Request, ok: boolean, error?: string) {
  if (wantsJson(req)) {
    return new Response(JSON.stringify(ok ? { ok } : { ok, error }), {
      status: ok ? 200 : 400,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  }
  let back = "https://pickle.tours/";
  try {
    const r = new URL(req.headers.get("referer") ?? "");
    if (r.hostname === "pickle.tours" || r.hostname.endsWith(".pickle.tours")) back = r.origin + r.pathname;
  } catch {}
  return Response.redirect(`${back}?contact=${ok ? "sent" : "error"}#contact`, 303);
}

export default async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await req.formData().catch(() => null);
  if (!form) return reply(req, false, "That didn't go through. Please try again.");
  const s = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);

  if (s("bot-field")) { trap("contact"); return reply(req, true); } // honeypot: pretend success, but log it

  const name = s("name", 120), email = s("email").toLowerCase(), message = s("message", 4000);
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply(req, false, "Please add your name, a valid email and a message.");
  }

  const secret = Netlify.env.get("TURNSTILE_SECRET");
  if (!secret) {
    await problem("contact: TURNSTILE_SECRET not set");
    return reply(req, false, "The form is down for a moment. Please email hello@pickle.tours.");
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-nf-client-connection-ip") || "";
  const vbody = new FormData();
  vbody.append("secret", secret);
  vbody.append("response", s("cf-turnstile-response", 2048));
  if (ip) vbody.append("remoteip", ip);
  const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: vbody })
    .then((r) => r.json()).catch(() => ({ success: false }));
  if (!v.success) return reply(req, false, "The spam check didn't pass. Please try again.");

  const rk = Netlify.env.get("RESEND_API_KEY");
  if (!rk) {
    await problem("contact: RESEND_API_KEY not set");
    return reply(req, false, "The form is down for a moment. Please email hello@pickle.tours.");
  }
  const page = s("page", 200);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Pickle Dot Tours website <noreply@pickle.tours>",
      to: [Netlify.env.get("CONTACT_TO") || "hello@pickle.tours"],
      reply_to: `${name} <${email}>`,
      subject: `Website note from ${name}`,
      text: `${message}\n\n— ${name} <${email}>\nEmail: ${email}\nSent from the footer form on pickle.tours${page}\n`,
    }),
  }).catch(() => null);
  if (!r || !r.ok) {
    await problem(`contact: Resend ${r?.status} ${r ? (await r.text()).slice(0, 300) : "network"}`);
    return reply(req, false, "That didn't go through. Please email hello@pickle.tours instead.");
  }
  ok("contact");
  return reply(req, true);
};

export const config: Config = { path: "/api/contact" };
