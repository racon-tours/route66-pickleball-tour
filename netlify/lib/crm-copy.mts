/**
 * A copy of each new sign-up for the Marblism CRM (Mike, 28 Dec 2026: "can't we have the signup alerts sent to pickle.dot.tours@gmail for the CRM?").
 *
 * Goes to the Gmail that Marblism reads, starting "FOR MARBLISM: NEW SIGN-UP", which is what Eva looks for. Facts only: never an approve
 * link, a private page link or an IP address, because approving stays with Mike. Rally sign-ups aren't here: their alert goes to
 * hello@pickle.tours, which is copied to the same Gmail. Never throws: a sign-up must not fail over it.
 */
import { problem } from "./problem.mts";

export type CrmKind = "Club" | "Ambassador" | "Coach";
export const CRM_TO = () => Netlify.env.get("CRM_COPY_TO") || "pickle.dot.tours@gmail.com";

export function crmMail(kind: CrmKind, name: string, facts: Record<string, string | undefined>) {
  const one = (s: string) => s.replace(/\s+/g, " ").trim();
  const lines = Object.entries(facts).filter(([, v]) => v && one(v)).map(([k, v]) => `${k}: ${one(v!).slice(0, 400)}`);
  return {
    from: "Pickle Dot Tours <noreply@pickle.tours>", to: [CRM_TO()],
    subject: `FOR MARBLISM: new ${kind.toLowerCase()} sign-up: ${one(name)}`.slice(0, 150),
    text: [`FOR MARBLISM: NEW SIGN-UP`, `Type: ${kind}`, `Name: ${one(name)}`, ...lines, ``,
      `Add or update this person in the CRM. Don't write to them: our website has already sent them their confirmation.`].join("\n"),
  };
}

export async function crmCopy(kind: CrmKind, name: string, facts: Record<string, string | undefined>): Promise<void> {
  try {
    const rk = Netlify.env.get("RESEND_API_KEY");
    if (!rk) return;
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${rk}`, "Content-Type": "application/json" },
      body: JSON.stringify(crmMail(kind, name, facts)), signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) await problem(`crm-copy: Resend ${r.status} for a ${kind} sign-up`);
  } catch (e) { await problem(`crm-copy: failed for a ${kind} sign-up`, e); }
}
