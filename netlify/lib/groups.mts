/**
 * Group Leader (GL) groups: one page per group at /group/<slug>.
 *
 * The groups, including each group's Tour Amigo promo code, live ONLY in the Netlify
 * environment variable GL_GROUPS — never in this repo, because every file in the repo is
 * served publicly (publish = "."). The code is never put on the page; it reaches people
 * only by email, after they request it (MailerLite group "GL Recruits" → 3-email series).
 *
 * GL_GROUPS is a JSON array, one object per group:
 *   { "slug": "joe-test", "group": "Joe's Test Group", "dir": "EB", "date": "2027-03-23",
 *     "code": "4H5ZST73", "active": true }
 * The code must match a Tour Commercial Rule in Tour Amigo that is limited to the same tour
 * and departure date (the rule, not this file, is what makes the discount work).
 */

export const SITE = "https://route66pickleballtour.com";

export interface Group {
  slug: string;
  group: string; // display name, e.g. "Joe's Test Group"
  dir: "EB" | "WB";
  date: string; // YYYY-MM-DD, the one departure this group travels on
  code: string;
  active?: boolean;
}

export const TOURS = {
  EB: { name: "Eastbound", route: "Santa Monica to Chicago", ref: "01a1a2255b5315987c0321a5550db202" },
  WB: { name: "Westbound", route: "Chicago to Santa Monica", ref: "01a1a22fc9167e9237109dec83fd5c8e" },
} as const;

export function groups(): Group[] {
  try {
    const raw = JSON.parse(Netlify.env.get("GL_GROUPS") || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (err) {
    console.error("groups: GL_GROUPS is not valid JSON", err);
    return [];
  }
}

export function groupBySlug(slug: string): Group | null {
  const s = slug.toLowerCase();
  const g = groups().find((x) => x.slug?.toLowerCase() === s);
  if (!g || g.active === false || !/^\d{4}-\d{2}-\d{2}$/.test(g.date) || !(g.dir in TOURS)) return null;
  return g;
}

export function pageUrl(g: Group) {
  return `${SITE}/group/${g.slug}`;
}

/** "Tuesday, March 23, 2027" */
export function longDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}

/** "Tuesday, March 23, 2027 (Eastbound, Santa Monica to Chicago)" — merged into the emails. */
export function departureText(g: Group) {
  const t = TOURS[g.dir];
  return `${longDate(g.date)} (${t.name}, ${t.route})`;
}

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
