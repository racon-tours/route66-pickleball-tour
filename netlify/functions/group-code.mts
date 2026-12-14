import type { Config } from "@netlify/functions";
import { problem, trap, ok } from "../lib/problem.mts";

/**
 * Group code request on an organizer's group page (pickle.tours/g/<slug>, served there at
 * /api/group-code by a 200 rewrite). A friend gives their name and email to receive the
 * organizer's group code (Mike, 13 Dec 2026); codes never appear on a page or in a post.
 *
 * Checks Cloudflare Turnstile, looks the code up by the page's slug, emails it to the friend via
 * Resend (reply-to hello@pickle.tours), then adds the friend to the MailerLite group
 * "Pickle Dot Tours — Group Friends" with their name and organizer. Nothing in MailerLite emails
 * that group by itself; a MailerLite failure never stops the code email.
 *
 * Env vars:
 *   GROUP_CODES         required. JSON, one entry per live organizer:
 *                       {"joe-test": {"code": "JOECODE", "name": "Joe"}}
 *                       Codes live only here, never in the repo (this repo is public).
 *   TURNSTILE_SECRET, RESEND_API_KEY, MAILERLITE_API_KEY   already set for the other forms.
 */
const ML = "https://connect.mailerlite.com/api";
const ML_GROUP = "Pickle Dot Tours — Group Friends";
const wantsJson = (req: Request) => (req.headers.get("accept") ?? "").includes("application/json");

type Org = { code: string; name: string };

function organizers(): Record<string, Org> {
  try {
    const raw = JSON.parse(Netlify.env.get("GROUP_CODES") || "{}");
    const out: Record<string, Org> = {};
    for (const [slug, v] of Object.entries<any>(raw)) {
      const code = String(typeof v === "string" ? v : v?.code ?? "").trim();
      if (code) out[slug.toLowerCase()] = { code, name: String(v?.name ?? "").trim() };
    }
    return out;
  } catch (e) {
    void problem("group-code: GROUP_CODES is not valid JSON", e);
    return {};
  }
}

function reply(req: Request, slug: string, ok: boolean, error?: string) {
  if (wantsJson(req)) {
    return new Response(JSON.stringify(ok ? { ok } : { ok, error }), {
      status: ok ? 200 : 400,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  }
  const back = `https://pickle.tours/g/${encodeURIComponent(slug || "")}`;
  return Response.redirect(`${back}?code=${ok ? "sent" : "error"}#code`, 303);
}

async function ml(path: string, init: RequestInit = {}) {
  const key = Netlify.env.get("MAILERLITE_API_KEY");
  if (!key) throw new Error("MAILERLITE_API_KEY not set");
  const res = await fetch(ML + path, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`MailerLite ${path} ${res.status} ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

/** Find-or-create the Group Friends group and the group_organizer field. */
async function mailerliteGroup(): Promise<string> {
  const fields = await ml(`/fields?limit=100`);
  if (!fields.data?.some((f: any) => f.key === "group_organizer")) {
    await ml(`/fields`, { method: "POST", body: JSON.stringify({ name: "Group Organizer", type: "text" }) });
  }
  const groups = await ml(`/groups?filter[name]=${encodeURIComponent(ML_GROUP)}&limit=50`);
  const g = groups.data?.find((x: any) => x.name === ML_GROUP);
  if (g) return g.id;
  return (await ml(`/groups`, { method: "POST", body: JSON.stringify({ name: ML_GROUP }) })).data.id;
}

export default async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await req.formData().catch(() => null);
  if (!form) return reply(req, "", false, "That didn't go through. Please try again.");
  const s = (k: string, max = 200) => String(form.get(k) ?? "").trim().slice(0, max);

  const slug = s("slug", 60).toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (s("bot-field")) { trap("group-code", { slug }); return reply(req, slug, true); } // honeypot: pretend success, but log it

  const name = s("name", 120), email = s("email").toLowerCase();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply(req, slug, false, "Please add your name and a valid email.");
  }

  const org = organizers()[slug];
  if (!org) {
    await problem(`group-code: no code set for "${slug}"`);
    return reply(req, slug, false, "This group's code isn't ready yet. Please email hello@pickle.tours.");
  }

  const secret = Netlify.env.get("TURNSTILE_SECRET");
  if (!secret) {
    await problem("group-code: TURNSTILE_SECRET not set");
    return reply(req, slug, false, "The form is down for a moment. Please email hello@pickle.tours.");
  }
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-nf-client-connection-ip") || "";
  const vbody = new FormData();
  vbody.append("secret", secret);
  vbody.append("response", s("cf-turnstile-response", 2048));
  if (ip) vbody.append("remoteip", ip);
  const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: vbody })
    .then((r) => r.json()).catch(() => ({ success: false }));
  if (!v.success) return reply(req, slug, false, "The spam check didn't pass. Please try again.");

  const rk = Netlify.env.get("RESEND_API_KEY");
  if (!rk) {
    await problem("group-code: RESEND_API_KEY not set");
    return reply(req, slug, false, "The form is down for a moment. Please email hello@pickle.tours.");
  }
  const who = org.name || "your organizer";
  const whose = org.name ? `${org.name}'s` : "your";
  const page = `https://pickle.tours/g/${slug}`;
  const first = name.split(/\s+/)[0];
  const text =
    `Hi ${first},\n\n` +
    `Here's the group code for ${whose} group on the Route 66 Pickleball Tour:\n\n` +
    `    ${org.code}\n\n` +
    `Enter it when you book to get the group price. You can book from ${whose} group page:\n${page}\n\n` +
    `The code is for ${who}'s group only, so please don't post it or pass it on.\n\n` +
    `Questions? Reply to this email or call or text 1-888-774-DINK.\n\n` +
    `Pickle Dot Tours\n`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Pickle Dot Tours <noreply@pickle.tours>",
      to: [`${name} <${email}>`],
      reply_to: "Pickle Dot Tours <hello@pickle.tours>",
      subject: org.name ? `Your group code for ${org.name}'s Route 66 group` : "Your Route 66 group code",
      text,
    }),
  }).catch(() => null);
  if (!r || !r.ok) {
    await problem(`group-code: Resend ${r?.status} ${r ? (await r.text()).slice(0, 300) : "network"}`);
    return reply(req, slug, false, "That didn't go through. Please email hello@pickle.tours instead.");
  }

  try {
    const gid = await mailerliteGroup();
    await ml(`/subscribers`, {
      method: "POST",
      body: JSON.stringify({
        email, groups: [gid], status: "active",
        fields: { name, group_organizer: slug },
        ...(ip ? { ip_address: ip } : {}),
      }),
    });
  } catch (e) {
    await problem("group-code: MailerLite", e);
  }
  ok("group-code", { slug });
  return reply(req, slug, true);
};

export const config: Config = { path: "/api/group-code" };
