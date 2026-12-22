import {
  type Organizer, type Mail, SITE, store, isProduction, isLive, listOrgs, emailKey, firstName, sha256Hex, sendBatch, base, esc, TZ,
  isCodeRally, rallyDeparture, rateCount, currentRate, currentSavings, RATE_STEP, RATE_CAP, balanceDateText, balanceReached, depText,
  depStartIso, orgPageUrl, rallyUrl, tagged, isWest,
} from "./rally.mts";
import { ROAD_STOPS, type RoadStop } from "./road-stops.mts";
import { problem } from "./problem.mts";

/**
 * Weekly rally updates (Mike, 21 Dec 2026: "we need to let people subscribe to the rally page for weekly updates -
 * rebrand the pftk email with the status of the rally discount added. organizer subscribed by default.").
 *
 * Tuesdays 7 am Central, code rallies only: the weekly Postcards template (newest blog post, one road stop, that day's
 * 2 pm info session) under the "Rally Report" header (Mike, 21 Dec 2026), with the rally's own discount status on top.
 * The template's "2027 departures" block is left out: a rally travels on one departure, and its button is in the status.
 * No tour prices. The discount amounts may be named: these go to people on the rally only (Mike, 17 Dec 2026).
 *
 * Who gets it: anyone who subscribed on the rally page, and the organizer unless they unsubscribed.
 *   weekly/sub/<org token>/<emailKey>  { email, first, at, off_at? }  (the organizer has one only once they unsubscribe)
 *   weekly/sent/<org token>            { week, count, rate }          last issue, so an issue can say what changed
 * It stops on the departure date. Switch: RALLY_WEEKLY below. While false the live site shows no form, says nothing about
 * it in the kit email and sends nothing; test copies always have it.
 */
export const RALLY_WEEKLY = true; // Mike, 21 Dec 2026, about 11 pm: "1. yes" to going live with the first send on Tue Dec 29
/** No issue goes out on the live site before this day (Mike, 21 Dec 2026). */
export const FIRST_ISSUE = "2026-12-29";
export const weeklyOn = () => RALLY_WEEKLY || !isLive();

export interface WeeklySub { email: string; first: string; at: string; off_at?: string }
export interface Post { title: string; link: string; desc: string }

const subKey = (o: Organizer, ek: string) => `weekly/sub/${o.token}/${ek}`;
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Signs an unsubscribe link: only someone holding the email can use it. */
export const updatesSig = async (o: Organizer, ek: string) => (await sha256Hex(`weekly:${o.token}:${ek}`)).slice(0, 32);
export const updatesUrl = async (o: Organizer, ek: string) => `${base()}/api/rally/unsubscribe?r=${o.slug}&u=${ek}&s=${await updatesSig(o, ek)}`;

const isOrgKey = async (o: Organizer, ek: string) => ek === (await emailKey(o.email));

/** Everyone getting the weekly email for a rally, the organizer first. */
export async function weeklyList(ctx: any, o: Organizer): Promise<{ ek: string; email: string; first: string; org: boolean }[]> {
  const st = store(ctx), pre = `weekly/sub/${o.token}/`, orgKey = await emailKey(o.email);
  const { blobs } = await st.list({ prefix: pre });
  const out: { ek: string; email: string; first: string; org: boolean }[] = [];
  let orgOff = false;
  for (const b of blobs) {
    const s = (await st.get(b.key, { type: "json" })) as WeeklySub | null, ek = b.key.slice(pre.length);
    if (ek === orgKey) { orgOff = !!s?.off_at; continue; }
    if (s && !s.off_at) out.push({ ek, email: s.email, first: s.first, org: false });
  }
  if (!orgOff) out.unshift({ ek: orgKey, email: o.email, first: o.first, org: true });
  return out;
}

/** Subscribe an email to a rally's weekly update. Returns "new", or "already" (nothing is emailed again). */
export async function weeklySubscribe(ctx: any, o: Organizer, email: string, name: string): Promise<"new" | "already"> {
  const st = store(ctx), ek = await emailKey(email), org = await isOrgKey(o, ek);
  const prev = (await st.get(subKey(o, ek), { type: "json" })) as WeeklySub | null;
  if (org && !prev?.off_at) return "already";
  if (!org && prev && !prev.off_at) return "already";
  if (org) await st.delete(subKey(o, ek));
  else await st.setJSON(subKey(o, ek), { email: email.trim().toLowerCase(), first: name ? firstName(name) : prev?.first ?? "", at: new Date().toISOString() } as WeeklySub);
  return "new";
}

export async function weeklyUnsubscribe(ctx: any, o: Organizer, ek: string): Promise<void> {
  const st = store(ctx), now = new Date().toISOString();
  const prev = (await st.get(subKey(o, ek), { type: "json" })) as WeeklySub | null;
  if (prev) { if (!prev.off_at) await st.setJSON(subKey(o, ek), { ...prev, off_at: now }); return; }
  if (await isOrgKey(o, ek)) await st.setJSON(subKey(o, ek), { email: o.email, first: o.first, at: o.created_at, off_at: now } as WeeklySub);
}

/** Deleting a rally takes its weekly list with it. */
export async function weeklyForget(ctx: any, orgToken: string): Promise<void> {
  const st = store(ctx);
  for (const b of (await st.list({ prefix: `weekly/sub/${orgToken}/` })).blobs) await st.delete(b.key);
  await st.delete(`weekly/sent/${orgToken}`);
}

// ---------- the week's content ----------

const unxml = (s: string) => s.replace(/^<!\[CDATA\[|\]\]>$/g, "").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim();

/** The newest blog post for guests from the last 7 days, or null (the email then leads with the road stop). Posts for
 *  clubs carry <category>club</category> in the feed and are skipped. */
export function newestPost(xml: string, now = Date.now()): Post | null {
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const tag = (t: string) => unxml(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(m[1])?.[1] ?? "");
    const at = Date.parse(tag("pubDate")), link = tag("link");
    if (tag("category") === "club" || !(at <= now && now - at < 7 * 86400000)) continue;
    if (!tag("title") || !/^https:\/\/pickle\.tours\/blog\//.test(link)) continue;
    return { title: tag("title"), link, desc: tag("description") };
  }
  return null;
}
async function fetchPost(): Promise<Post | null> {
  try {
    const r = await fetch("https://pickle.tours/blog/feed.xml", { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return newestPost(await r.text());
  } catch (e) { await problem(`rally weekly: blog feed not read, sent without the blog block: ${(e as Error).message}`); return null; }
}

const centralParts = (d: Date) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(d).map((p) => [p.type, p.value]));
export const weekOf = (d = new Date()) => { const p = centralParts(d); return `${p.year}-${p.month}-${p.day}`; };
/** True from 7:00 to 7:59 am Central on a Tuesday, summer and winter. */
export const isSendHour = (d = new Date()) => { const p = centralParts(d); return p.weekday === "Tue" && p.hour === "07" && weekOf(d) >= FIRST_ISSUE; };

/** One stop a week, in the rally's own direction, starting over after the last. */
export function stopFor(o: Organizer, day: string): RoadStop {
  const n = Math.floor(Date.parse(`${day}T12:00:00Z`) / (7 * 86400000)), list = isWest(rallyDeparture(o)) ? ROAD_STOPS : [...ROAD_STOPS].reverse();
  return list[n % list.length];
}

// ---------- the email ----------

const BODY = "font-family:'Atkinson Hyperlegible Next',Arial,Helvetica,sans-serif;", HEAD = "font-family:'Passion One','Arial Black',Arial,sans-serif;";
const LABEL = "font-family:'Barlow Condensed','Arial Narrow',Arial,sans-serif;font-weight:700;letter-spacing:.08em;text-transform:uppercase;";
const button = (label: string, href: string, bg: string, fg: string) =>
  `<a href="${esc(href)}" style="${LABEL}display:inline-block;background:${bg};color:${fg};text-decoration:none;font-size:18px;line-height:1;padding:14px 24px;border-radius:999px;margin:0 8px 10px 0">${esc(label)}</a>`;
const block = (kicker: string, title: string, inner: string) => `<tr><td style="padding:26px 0 0;border-top:1px solid #F0B478">
<div style="${LABEL}font-size:15px;color:#0135A4;margin:0 0 4px">${esc(kicker)}</div>
<div style="${HEAD}font-size:27px;line-height:30px;color:#D40000;margin:0 0 8px">${title}</div>${inner}</td></tr><tr><td style="height:24px;line-height:24px;font-size:0">&nbsp;</td></tr>`;
const p = (s: string) => `<p style="margin:0 0 14px">${s}</p>`;

export interface Status { count: number; rate: number; saved: number; gained: number; next: string; final: boolean }
/** Where the rally stands, and how many guests booked since the last issue. */
export function weeklyStatus(o: Organizer, prev: { count: number } | null): Status {
  const dep = rallyDeparture(o), count = rateCount(o), rate = currentRate(o), final = balanceReached(dep);
  const gained = prev ? Math.max(0, count - prev.count) : 0;
  const next = final ? "That's the group's final discount. Anyone who books with the code now gets it too, while seats last."
    : rate >= RATE_CAP ? "That's the top discount, and it stays there. There's still room for more friends, while seats last."
    : `The next guest to book makes it ${usd(Math.min(RATE_CAP, rate + RATE_STEP))} per person for everyone, all the way up to ${usd(RATE_CAP)}.`;
  return { count, rate, saved: currentSavings(o), gained, next, final };
}

/** What an organizer can copy and text. No dollar amounts: it may be passed on (Mike, 17 Dec 2026). */
export function friendText(o: Organizer, s: Status): string {
  const more = s.final || s.rate >= RATE_CAP ? `Book with our rally code ${o.rally_code?.code ?? ""} for the group discount.` : "The more of us who book, the more we all save.";
  return `I'm getting a group together for the Route 66 Pickleball Tour, ${depText(rallyDeparture(o))}. ${more} Want to come? ${rallyUrl(o).replace(/^https:\/\//, "")}`;
}

/** `subs`: everyone getting this rally's update, the reader included (Mike, 21 Dec 2026: "it should also say how many
 *  subscribers their rally page has, including the recipient"). */
export async function weeklyEmail(o: Organizer, to: { ek: string; email: string; first: string; org: boolean }, s: Status, post: Post | null, stop: RoadStop, subs: number): Promise<Mail> {
  const dep = rallyDeparture(o), code = o.rally_code?.code ?? "", off = await updatesUrl(o, to.ek);
  const whose = to.org ? "Your" : `${o.first}'s`;
  const news = s.gained ? `${many(s.gained, "more guest")} booked since last week.` : s.count ? `${many(s.count, "guest")} ${s.count === 1 ? "has" : "have"} booked so far.` : "The first booking is still up for grabs.";
  const subject = `${whose} rally: ${usd(s.rate)} off per person${s.final ? ", final" : s.rate >= RATE_CAP ? ", the maximum" : " and growing"}`;
  const preview = `${news}${post ? ` Plus this week's postcard: ${post.title}` : ` Plus a stop on the Mother Road: ${stop.name}`}`;
  const rally = tagged(o, "weekly"), info = "https://pickle.tours/webinars/info-session";
  const cell = (n: string, l: string) => `<td width="33%" valign="top" style="width:33%;padding:12px 8px 0 0"><div style="${HEAD}font-size:26px;line-height:28px;color:#fff">${n}</div><div style="${BODY}font-size:14px;line-height:19px;color:#FEEFD0">${l}</div></td>`;
  const final = s.final ? "The count is final" : `Final count ${balanceDateText(dep)}`;
  // The organizer's job is recruiting, so sharing comes first in theirs (Mike, 21 Dec 2026).
  const book = (bg: string, fg: string) => button("Book with the code", `${rally}#book-group`, bg, fg);
  const buttons = to.org ? button("Share the rally", orgPageUrl(o), "#E7FB20", "#04421D") + book("#FEEFD0", "#0135A4")
    : book("#E7FB20", "#04421D") + button("Share the rally", rally, "#FEEFD0", "#0135A4");
  const msg = friendText(o, s), ask = to.org ? `<tr><td style="padding:18px 0 0"><div style="${LABEL}font-size:15px;color:#0135A4;margin:0 0 8px">Copy this and text it to a friend</div>
<div style="background:#FFF6E3;border:2px dashed #F0B478;border-radius:12px;padding:16px 18px">${esc(msg)}</div></td></tr>` : "";
  const status = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0135A4;border-radius:14px"><tr><td style="padding:22px 22px 14px">
<div style="${LABEL}font-size:15px;color:#E7FB20">${esc(whose)} rally right now</div>
<div style="${HEAD}font-size:44px;line-height:46px;color:#E7FB20;margin:4px 0 2px">${usd(s.rate)} off per person</div>
<div style="${BODY}font-size:16px;line-height:23px;color:#fff">${esc(news)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${cell(String(s.count), `guest${s.count === 1 ? "" : "s"} booked with the code`)}${cell(usd(s.saved), "saved by the group in all")}${cell(String(subs), subs === 1 ? "subscribed to this rally: you" : "subscribed to this rally, including you")}</tr></table>
<p style="${BODY}font-size:16px;line-height:23px;color:#fff;margin:16px 0 14px">${esc(s.next)}</p>
${buttons}
<p style="${BODY}font-size:14px;line-height:20px;color:#FEEFD0;margin:4px 0 6px">Rally code <strong>${esc(code)}</strong> &middot; ${esc(depText(dep))} &middot; ${esc(final)}</p>
</td></tr></table>`;
  const why = s.final ? "" : "Booking early never costs anyone. Everybody in the group gets the final discount before their balance is due.";
  const blog = post ? block("This week on the blog", `<a href="${esc(post.link)}" style="color:#D40000;text-decoration:none">${esc(post.title)}</a>`, p(esc(post.desc)) + button("Read the post", post.link, "#D40000", "#fff")) : "";
  const road = block("From the road", esc(stop.name), `<div style="font-size:14px;color:#6b625b;margin:0 0 8px">${esc(stop.where)}</div>${p(esc(stop.story))}${p(`<strong>Fun fact:</strong> ${esc(stop.fact)}`)}${button("See the full itinerary", `${SITE}/itinerary`, "#0135A4", "#fff")}`);
  const session = block("Today at 2pm Central", "Ask us anything", p("Join our free 45-minute info session on Zoom. We walk the route day by day and answer every question you bring. Bring a friend.") + button("Save a seat", info, "#04421D", "#fff"));
  const reason = to.org ? "You're getting this because you started this rally." : `You're getting this because you asked for weekly updates on ${o.first}'s rally.`;
  const legal = "The hotels, pickleball venues, restaurants and stops named in this email are representative of the Route 66 Pickleball Tour. They can differ between the westbound and eastbound itineraries and from one departure to another, and any of them may be replaced with one of equal or similar quality. The itinerary for your departure and our Booking Terms govern. Pickle Dot Tours is a trade name of Nichols & Company.";
  const reg = "CA CST 2175274-50 · Fla. Seller of Travel Reg. No. ST150318 · WA UBI 606297094";
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Passion+One:wght@700&family=Barlow+Condensed:wght@700&family=Atkinson+Hyperlegible+Next:wght@400;700&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:#fff"><div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:#fff">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:608px;${BODY}font-size:17px;line-height:26px;color:#2E2925;text-align:left">
<tr><td style="background:#D40000;padding:5px;border-radius:12px"><a href="${esc(rally)}"><img src="https://pickle.tours/assets/email/header-rally-report.jpg" width="598" alt="Rally Report: weekly news from your Route 66 rally" style="display:block;width:100%;height:auto;border:0;border-radius:8px"></a></td></tr>
<tr><td style="padding:22px 0 0">${p(`Hi ${esc(to.first || "there")},`)}${p(to.org ? "Here's where your rally stands this week, and a postcard from the road to go with it." : `Here's where ${esc(o.first)}'s rally stands this week, and a postcard from the road to go with it.`)}</td></tr>
<tr><td>${status}</td></tr>${ask}
<tr><td style="padding:18px 0 10px">${why ? p(why) : ""}</td></tr>
${blog}${road}${session}
<tr><td style="padding:22px 0 0;border-top:1px solid #F0B478">${p("See you on the road,")}
<div style="${HEAD}font-size:28px;line-height:30px;color:#D40000">Mike &amp; Trina</div>
<img src="https://pickle.tours/assets/email/mike-trina.jpg" width="104" height="104" alt="Trina and Mike Nichols" style="display:block;border:0;border-radius:52px;margin:10px 0">
<div style="font-size:15px;font-weight:700"><a href="tel:+18887743465" style="color:#04421D;text-decoration:none">1-888-774-DINK</a></div>
<img src="https://pickle.tours/assets/email/footer-pickle-dot-tours.png" width="300" alt="Pickle Dot Tours" style="display:block;width:300px;max-width:100%;height:auto;border:0;border-radius:6px;margin:12px 0 18px">
<p style="font-size:12px;line-height:18px;color:#444F47;margin:0 0 10px"><strong>Pickle Dot Tours</strong>, 4303 McPherson Avenue, St. Louis, MO 63108<br>${esc(reg)}</p>
<p style="font-size:12px;line-height:18px;color:#444F47;margin:0 0 10px"><strong>About hotels, venues and stops:</strong> ${esc(legal)}</p>
<p style="font-size:13px;line-height:19px;color:#444F47;margin:0">${esc(reason)} <a href="${esc(off)}" style="color:#D40000">Unsubscribe from this rally's updates</a>.</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `Hi ${to.first || "there"},

${whose} rally right now: ${usd(s.rate)} off per person
${news}
${many(s.count, "guest")} booked with the code. ${usd(s.saved)} saved by the group in all.
${subs === 1 ? "You're the first to subscribe to this rally's updates." : `${subs} people are subscribed to this rally's updates, including you.`}
${s.next}
${why ? why + "\n" : ""}
Rally code ${code}, ${depText(dep)}. ${final}.
Book with the code: ${rally}
${to.org ? `Your page, with everything to share: ${orgPageUrl(o)}\n\nCopy this and text it to a friend:\n${msg}\n` : ""}
${post ? `This week on the blog: ${post.title}\n${post.desc}\n${post.link}\n\n` : ""}From the road: ${stop.name}, ${stop.where}
${stop.story}
Fun fact: ${stop.fact}
${SITE}/itinerary

Ask us anything, today at 2pm Central
Join our free 45-minute info session on Zoom. ${info}

See you on the road,
Mike & Trina
1-888-774-DINK

Pickle Dot Tours, 4303 McPherson Avenue, St. Louis, MO 63108
${reg}
${legal}

${reason} Unsubscribe from this rally's updates: ${off}
`;
  return { to: to.email, subject, html, text, headers: { "List-Unsubscribe": `<${off}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
}

/** Right after someone subscribes on a rally page. */
export async function followEmail(o: Organizer, email: string, first: string): Promise<Mail> {
  const s = weeklyStatus(o, null), off = await updatesUrl(o, await emailKey(email)), rally = tagged(o, "follow");
  const line = `Right now the group discount is ${usd(s.rate)} off per person. ${s.next}`;
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#FEEFD0"><div style="max-width:600px;margin:0 auto;padding:24px 18px;${BODY}font-size:16px;line-height:1.5;color:#14211F">
<div style="background:#fff;border-radius:14px;padding:22px"><p>Hi ${esc(first || "there")},</p><p>You're signed up for weekly updates on ${esc(o.first)}'s rally for the Route 66 Pickleball Tour, ${esc(depText(rallyDeparture(o)))}. Every Tuesday morning we'll send you where the group discount stands, with a postcard from the road.</p>
<p>${esc(line)}</p><p>${button("See the rally page", rally, "#D40000", "#fff")}</p><p style="font-size:13px;color:#6B5A48">Didn't ask for this, or changed your mind? <a href="${esc(off)}" style="color:#6B5A48">Unsubscribe</a>.</p></div>
<p style="font-size:12px;color:#6B5A48;margin:16px 4px 0">Pickle Dot Tours, 4303 McPherson Avenue, St. Louis, MO 63108 &middot; 1-888-774-DINK</p></div></body></html>`;
  const text = `Hi ${first || "there"},

You're signed up for weekly updates on ${o.first}'s rally for the Route 66 Pickleball Tour, ${depText(rallyDeparture(o))}. Every Tuesday morning we'll send you where the group discount stands, with a postcard from the road.

${line}

The rally page: ${rally}

Didn't ask for this, or changed your mind? Unsubscribe: ${off}

Pickle Dot Tours, 4303 McPherson Avenue, St. Louis, MO 63108, 1-888-774-DINK
`;
  return { to: email, subject: `You'll get weekly updates on ${o.first}'s rally`, html, text, headers: { "List-Unsubscribe": `<${off}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
}

/** Send this week's issue for every live code rally. Each rally is marked before its emails go, so a second run the same
 *  day sends nothing twice. `again` (test copies only) sends regardless. */
export async function sendWeekly(ctx: any, again = false): Promise<{ rallies: number; emails: number }> {
  const st = store(ctx), day = weekOf(), out = { rallies: 0, emails: 0 };
  const orgs = (await listOrgs(ctx)).filter((o) => isCodeRally(o) && (o.rally_code?.made_at || (again && !isProduction(ctx))) && depStartIso(rallyDeparture(o)) > day);
  if (!orgs.length) return out;
  const post = await fetchPost();
  for (const o of orgs) {
    try {
      const prev = (await st.get(`weekly/sent/${o.token}`, { type: "json" })) as { week: string; count: number } | null;
      if (prev?.week === day && !(again && !isProduction(ctx))) continue;
      const list = await weeklyList(ctx, o), s = weeklyStatus(o, prev);
      await st.setJSON(`weekly/sent/${o.token}`, { week: day, count: s.count, rate: s.rate });
      if (!list.length) continue;
      const stop = stopFor(o, day);
      const mails = await Promise.all(list.map((to) => weeklyEmail(o, to, s, post, stop, list.length)));
      const n = await sendBatch(ctx, mails);
      if (n < mails.length) await problem(`rally weekly ${o.slug}: ${n} of ${mails.length} emails sent`);
      out.rallies++; out.emails += n;
    } catch (e) { await problem(`rally weekly ${o.slug}: ${(e as Error).message}`); }
  }
  return out;
}

