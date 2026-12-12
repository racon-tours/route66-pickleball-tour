import type { Context, Config } from "@netlify/functions";
import { groupBySlug, pageUrl, departureText } from "../lib/groups.mts";

/**
 * POST /api/group-code — the "Email me my code" form on /group/<slug>.
 * Adds the visitor to the MailerLite group "GL Recruits" with the group's code, name, page and
 * departure in custom fields (gl_code, gl_group, gl_page, gl_departure). Joining the group starts
 * the 3-email series, which merges those fields in. The code comes from GL_GROUPS (server-side)
 * and is never sent to the browser.
 *
 * Env: MAILERLITE_API_KEY (already set for the waitlist), GL_GROUPS (see netlify/lib/groups.mts),
 *      optional MAILERLITE_GL_GROUP_ID (defaults to the "GL Recruits" group).
 */

const GL_GROUP_ID = "206620739012396105"; // MailerLite "GL Recruits"

function redirect(to: string) {
  return new Response(null, { status: 303, headers: { Location: to } });
}
const clean = (v: FormDataEntryValue | null, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export default async (req: Request, _ctx: Context) => {
  if (req.method !== "POST") return redirect("/");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return redirect("/");
  }

  const slug = clean(form.get("group"), 60).toLowerCase();
  const g = /^[a-z0-9-]{2,60}$/.test(slug) ? groupBySlug(slug) : null;
  if (!g) return redirect("/");
  const back = `/group/${g.slug}`;

  if (clean(form.get("bot-field"))) return redirect(`${back}?sent=1#code`); // honeypot

  const email = clean(form.get("email")).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return redirect(`${back}?sent=error#code`);
  const name = clean(form.get("name"), 60);

  const apiKey = Netlify.env.get("MAILERLITE_API_KEY");
  if (!apiKey || !g.code) {
    console.error("group-code: MAILERLITE_API_KEY or the group's code is missing");
    return redirect(`${back}?sent=error#code`);
  }

  try {
    const res = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        email,
        groups: [Netlify.env.get("MAILERLITE_GL_GROUP_ID") || GL_GROUP_ID],
        fields: {
          ...(name ? { name } : {}),
          gl_code: g.code,
          gl_group: g.group,
          gl_page: pageUrl(g),
          gl_departure: departureText(g),
          signup_source: `gl:${g.slug}`,
        },
        status: "active",
        ip_address: req.headers.get("x-nf-client-connection-ip") ?? undefined,
        subscribed_at: new Date().toISOString().replace("T", " ").slice(0, 19),
      }),
    });
    if (!res.ok) {
      console.error(`group-code: MailerLite ${res.status} ${(await res.text().catch(() => "")).slice(0, 500)}`);
      return redirect(`${back}?sent=error#code`);
    }
  } catch (err) {
    console.error("group-code: request failed", err);
    return redirect(`${back}?sent=error#code`);
  }
  return redirect(`${back}?sent=1#code`);
};

export const config: Config = { path: "/api/group-code" };
