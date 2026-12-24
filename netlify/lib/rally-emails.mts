/** The rally program's emails. Wording follows the rally page preview Mike reviewed on 13 Dec 2026. No tour prices.
 *  Rate rallies (isRateRally, Mike 17 Dec 2026) get their own wording: no 12, no free seat, no booking window. Their
 *  emails go to people on the rally only, so they may name the group discount in dollars. */
import {
  Organizer, Join, Mail, SITE, GROUP_MIN, SECOND_SEAT_AT, esc, depText, niceDate, rallyUrl, orgPageUrl, flyerUrl,
  tagged, shareText, postText, base, adminUrl, countText, depShort, groupOf, orgDates, isRateRally, rallyDeparture, currentRate,
  RATE_STEP, RATE_CAP, balanceDateText, launchOn, type PersonCode, isCodeRally, wetravelUrl,
} from "./rally.mts";
import { weeklyOn } from "./rally-weekly.mts";

const BOOKING_TERMS = "https://pickle.tours/booking-terms";
const PHONE = "1-888-774-DINK";

export function layout(inner: string): string {
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#FEEFD0">
<div style="max-width:600px;margin:0 auto;padding:24px 18px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#14211F">
<div style="background:#fff;border-radius:14px;padding:22px 22px 18px">${inner}</div>
<p style="font-size:12px;color:#6B5A48;margin:16px 4px 0">Pickle Dot Tours, St. Louis, MO &middot; Call or text ${PHONE} &middot; <a style="color:#6B5A48" href="mailto:hello@pickle.tours">hello@pickle.tours</a></p>
</div></body></html>`;
}

const pill = "display:inline-block;color:#fff;text-decoration:none;font-weight:700;padding:10px 18px;border-radius:999px;margin:0 6px 8px 0;font-size:15px;background:";

function btn(label: string, href: string, color: string) {
  return `<a style="display:inline-block;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;font-size:16px;background:${color}" href="${esc(href)}">${esc(label)}</a>`;
}

function shareBlock(o: Organizer, lead: string, tag: string) {
  const u = (v: string) => tagged(o, `${tag}-${v}`);
  const sms = "sms:?&body=" + encodeURIComponent(shareText(o, u("text")));
  const mail = "mailto:?subject=" + encodeURIComponent("Want to join our Route 66 pickleball trip?") + "&body=" + encodeURIComponent(shareText(o, u("email")));
  const fb = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(u("facebook"));
  const html = `<p>${lead}</p><p><a style="${pill}#04421D" href="${esc(sms)}">Text it</a><a style="${pill}#0135A4" href="${esc(mail)}">Email it</a><a style="${pill}#1877F2" href="${esc(fb)}">Share on Facebook</a></p>
<p style="font-size:14px">Or copy this link: <a href="${esc(rallyUrl(o))}">${esc(rallyUrl(o))}</a></p>`;
  return { html, text: `${lead.replace(/&rsquo;/g, "'")}\n${rallyUrl(o)}` };
}

function otr(lead: string) {
  const html = `<div style="margin-top:18px;padding:16px 18px;border-radius:14px;background:#0135A4;color:#FEEFD0">
<p style="margin:0 0 4px;font-weight:700;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#E7FB20">On the Road</p>
<p style="margin:0 0 6px;font-size:18px;font-weight:700;color:#fff">${lead}</p>
<p style="margin:0 0 12px">12 daily emails, one for each day of the tour: the hotels, the landmarks, the roadside wonders and posh resorts.</p>
<a style="display:inline-block;color:#04421D;background:#E7FB20;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:999px" href="${SITE}/#on-the-road">Show Me the Tour</a></div>`;
  return { html, text: `On the Road: ${lead} 12 daily emails, one for each day of the tour. Sign up: ${SITE}/#on-the-road` };
}

const plain = (s: string) => s.replace(/&rsquo;/g, "'").replace(/&ndash;/g, "–").replace(/&amp;/g, "&");
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const STEP = usd(RATE_STEP), CAP = usd(RATE_CAP);

/** To the organizer, right after the groups form. */
export function kitEmail(o: Organizer): Mail {
  if (isCodeRally(o)) return codeKitEmail(o);
  if (isRateRally(o)) return rateKitEmail(o);
  const n = orgDates(o).length;
  const scope = n === 1 ? "the departure you picked" : n ? `the ${n} departures you picked` : "any 2027 departure they could make";
  const share = shareBlock(o, "Send it to your friends now:", "kit");
  const road = otr("While your friends sign up, see the whole tour day by day.");
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>Your rally page is live: <a href="${esc(rallyUrl(o))}">${esc(rallyUrl(o))}</a>. It shows your note at the top, then lets friends sign up for ${scope}.</p>
${share.html}
<p><strong>Here&rsquo;s how it works from here</strong></p>
<ol>
<li>Friends sign up on your page and pick their dates. Nothing to pay until your group reaches ${GROUP_MIN} or more, and we&rsquo;ll email everyone when that happens.</li>
<li>When ${GROUP_MIN} people pick the same departure, everyone who picked it gets your group code and has 3 business days to book with a refundable deposit.</li>
<li>Once ${GROUP_MIN} have booked, the group is confirmed and we book your free seat. At ${SECOND_SEAT_AT}, you earn a second free seat.</li>
</ol>
<p><strong>Your kit</strong></p>
<ul>
<li><a href="${esc(flyerUrl(o))}">Your printable flyer</a>, with a QR code to your rally page.</li>
<li>Share images for Facebook, Instagram and Pinterest, on <a href="${esc(orgPageUrl(o))}">your own page</a>.</li>
<li>A ready-made post for Facebook, a club newsletter or a group chat:</li>
</ul>
<p style="background:#F7F5EE;border-left:4px solid #D40000;padding:10px 14px;white-space:pre-wrap">${esc(postText(o))}</p>
<p><a href="${esc(orgPageUrl(o))}">Your own page</a> shows how many have signed up for each departure. Keep that link to yourself.</p>
<p>We&rsquo;ll email you each time someone signs up. Questions? Just reply to this email, or call or text ${PHONE}.</p>
${road.html}`);
  const text = `Hi ${o.first},

Your rally page is live: ${rallyUrl(o)}
It shows your note at the top, then lets friends sign up for ${scope}.

${share.text}

How it works from here
1. Friends sign up on your page and pick their dates. Nothing to pay until your group reaches ${GROUP_MIN} or more, and we'll email everyone when that happens.
2. When ${GROUP_MIN} people pick the same departure, everyone who picked it gets your group code and has 3 business days to book with a refundable deposit.
3. Once ${GROUP_MIN} have booked, the group is confirmed and we book your free seat. At ${SECOND_SEAT_AT}, you earn a second free seat.

Your printable flyer: ${flyerUrl(o)}

Share images for Facebook, Instagram and Pinterest are on your own page (link below).

A ready-made post:
${postText(o)}

Your own page (keep this link to yourself): ${orgPageUrl(o)}

We'll email you each time someone signs up. Questions? Just reply, or call or text ${PHONE}.

${road.text}
`;
  return { to: o.email, subject: "Your Route 66 rally kit is ready", html, text };
}

/** Rate rallies: the kit email, describing the growing group discount. */
function rateKitEmail(o: Organizer): Mail {
  const n = orgDates(o).length;
  const scope = n === 1 ? "the departure you picked" : n ? `the ${n} departures you picked` : "any 2027 departure they could make";
  const share = shareBlock(o, "Send it to your friends now:", "kit");
  const road = otr("While your friends sign up, see the whole tour day by day.");
  // A rally started with one date travels on it from the start (rally-start locks it right after this email).
  const held = rallyDeparture(o) || (orgDates(o).length === 1 ? orgDates(o)[0] : "");
  const steps = [
    held
      ? `Your rally travels together on ${esc(depText(held))}. Friends sign up on your page, and each of them gets a code of their own by email to book with. There&rsquo;s no need to wait for anyone: everyone can book as soon as they have their code.`
      : "Friends sign up on your page and tick the dates they could make. Your rally travels together on one departure: the first of your dates that anyone books. Whoever&rsquo;s ready presses Book this date on your page. That can be you.",
    ...(held ? [] : ["From then on, everyone on that date gets a code of their own by email, and can go ahead and book. There&rsquo;s no need to wait for anyone."]),
    `Each code is worth the group discount at the time we send it, taken off per person at checkout. ${launchOn() ? "It&rsquo;s one code per booking, so you can&rsquo;t use your rally code and our launch code together. It doesn&rsquo;t combine with any other code or offer either." : "It&rsquo;s one code per booking, so it doesn&rsquo;t combine with any other code or offer."} Each booking is an ordinary booking under our <a href="${BOOKING_TERMS}">booking terms</a>, made whenever that person is ready.`,
    `You&rsquo;ve already earned your group its first ${STEP} off per person, just by starting this rally. Every guest who books adds another ${STEP} off per person for everyone, up to ${CAP} per person.`,
    `We count the bookings on the balance date, 75 days before departure. Everyone in your group gets the group&rsquo;s final discount before their balance is due: we take whatever more the group earned off each booking then. So nobody loses out by booking early.`,
    ...(o.booked === "Yes" && held ? [`You told us you&rsquo;ve already booked this departure, so you don&rsquo;t need a code. You get the group&rsquo;s final discount on your booking the same way. If you booked with our launch code, you keep that too, up to ${CAP} per person in all.`] : []),
  ];
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>Your rally page is live: <a href="${esc(rallyUrl(o))}">${esc(rallyUrl(o))}</a>. It shows your note at the top, then lets friends sign up for ${scope}.</p>
${share.html}
<p><strong>Here&rsquo;s how it works from here</strong></p>
<ol>${steps.map((s) => `<li>${s}</li>`).join("\n")}</ol>
<p>There&rsquo;s no minimum group size and no deadline to book, other than seats running out.</p>
<p><strong>Your kit</strong></p>
<ul>
<li><a href="${esc(flyerUrl(o))}">Your printable flyer</a>, with a QR code to your rally page.</li>
<li>Share images for Facebook, Instagram and Pinterest, on <a href="${esc(orgPageUrl(o))}">your own page</a>.</li>
<li>A ready-made post for Facebook, a club newsletter or a group chat:</li>
</ul>
<p style="background:#F7F5EE;border-left:4px solid #D40000;padding:10px 14px;white-space:pre-wrap">${esc(postText(o))}</p>
<p>Please keep the dollar amounts to your rally page and our emails, and out of public posts. The post above is ready to go as it is.</p>
<p><a href="${esc(orgPageUrl(o))}">Your own page</a> shows who&rsquo;s signed up and your group discount. Keep that link to yourself.</p>
<p>We&rsquo;ll email you each time someone signs up. Questions? Just reply to this email, or call or text ${PHONE}.</p>
${road.html}`);
  const text = `Hi ${o.first},

Your rally page is live: ${rallyUrl(o)}
It shows your note at the top, then lets friends sign up for ${scope}.

${share.text}

How it works from here
${steps.map((s, i) => `${i + 1}. ${plain(s.replace(/<[^>]+>/g, ""))}`).join("\n")}
Booking terms: ${BOOKING_TERMS}

There's no minimum group size and no deadline to book, other than seats running out.

Your printable flyer: ${flyerUrl(o)}

Share images for Facebook, Instagram and Pinterest are on your own page (link below).

A ready-made post:
${postText(o)}

Please keep the dollar amounts to your rally page and our emails, and out of public posts. The post above is ready to go as it is.

Your own page (keep this link to yourself): ${orgPageUrl(o)}

We'll email you each time someone signs up. Questions? Just reply, or call or text ${PHONE}.

${road.text}
`;
  return { to: o.email, subject: "Your Route 66 rally kit is ready", html, text };
}

/** To an organizer who already has a page and filled in the form again. */
export function kitAgainEmail(o: Organizer): Mail {
  const m = kitEmail(o);
  return { ...m, subject: "Your Route 66 rally page (again)" };
}

/** To a friend, right after Count me in. Each departure they picked is described by where its group stands:
 *  open (the code went out in its own email just now), waiting (reached 12, code coming), or still forming. */
export function friendEmail(o: Organizer, j: Join, waiting: string[] = [], open: string[] = []): Mail {
  if (isRateRally(o)) return rateFriendEmail(o, j, waiting, open);
  const picks = j.departures.map((d) => `<li>${esc(depText(d))}</li>`).join("");
  const shut = j.departures.filter((d) => !waiting.includes(d) && !open.includes(d) && groupOf(o, d).status !== "forming");
  const forming = j.departures.filter((d) => !waiting.includes(d) && !open.includes(d) && !shut.includes(d));
  const share = shareBlock(o, "The more who sign up, the sooner the group is on. Know someone who&rsquo;d come?", "friend");
  const road = otr("While you wait, see the whole tour day by day.");
  const list = (ds: string[]) => ds.map(depShort).join("; ");
  const lines: string[] = [];
  if (open.length) lines.push(`<strong>${esc(list(open))}: ${esc(o.first)}&rsquo;s group is already on.</strong> We&rsquo;ve emailed you the group code separately. Book with it by the date in that email.`);
  if (waiting.length) lines.push(`<strong>${esc(list(waiting))}: the group has reached ${GROUP_MIN}.</strong> We&rsquo;re setting up the group code and will email it to you soon. Then you&rsquo;ll have 3 business days to book.`);
  if (shut.length) lines.push(`<strong>${esc(list(shut))}:</strong> booking with ${esc(o.first)}&rsquo;s group code has closed for ${shut.length === 1 ? "this departure" : "these departures"}. You can still book on your own at <a href="${SITE}/#book">route66pickleballtour.com</a>.`);
  if (forming.length) lines.push(`<strong>${esc(list(forming))}: nothing to pay until ${GROUP_MIN} people pick ${forming.length === 1 ? "it" : "the same one"}.</strong> When that happens we&rsquo;ll email you ${esc(o.first)}&rsquo;s group code, and you&rsquo;ll have 3 business days to book at the group price with a deposit.`);
  const html = layout(`<p>Hi ${esc(j.first)},</p>
<p>Thanks for joining ${esc(o.first)}&rsquo;s rally for the Route 66 Pickleball Tour. ${esc(o.first)} can earn a free seat on the tour when people join the group. You picked:</p>
<ul>${picks}</ul>
${lines.map((l) => `<p>${l}</p>`).join("\n")}
<p>Once ${GROUP_MIN} have booked on a departure, its group is confirmed.</p>
${j.roommate ? `<p>You said you&rsquo;d like to see possible roommate matches. Matching starts once the group is on and deposits open, and we&rsquo;ll check with you before we share your name with anyone.</p>\n` : ""}<p>Want to change your dates? Fill in the form on <a href="${esc(rallyUrl(o))}">the rally page</a> again with the same email, or just reply to this email.</p>
${share.html}
${road.html}`);
  const text = `Hi ${j.first},

Thanks for joining ${o.first}'s rally for the Route 66 Pickleball Tour. ${o.first} can earn a free seat on the tour when people join the group. You picked:
${j.departures.map((d) => "- " + depText(d)).join("\n")}

${lines.map((l) => plain(l.replace(/<[^>]+>/g, ""))).join("\n\n")}

Once ${GROUP_MIN} have booked on a departure, its group is confirmed.
${j.roommate ? "\nYou said you'd like to see possible roommate matches. Matching starts once the group is on and deposits open, and we'll check with you before we share your name with anyone.\n" : ""}
Want to change your dates? Fill in the form on the rally page again with the same email, or just reply.

${plain(share.text)}

${road.text}
`;
  return { to: j.email, subject: `You're on ${o.first}'s Route 66 rally`, html, text };
}

/** The group discount, said the same way in every rate-rally email. */
function rateLine(o: Organizer): string {
  return `The group discount grows with every booking: ${STEP} off per person for ${esc(o.first)} starting the rally, plus ${STEP} for each guest who books, up to ${CAP} per person. Right now it&rsquo;s <strong>${usd(currentRate(o))} per person</strong>. Everyone in the group gets the group&rsquo;s final discount before their balance is due, so there&rsquo;s no reason to wait.`;
}

/** Rate rallies: to a friend, right after Count me in (or Book this date). */
function rateFriendEmail(o: Organizer, j: Join, waiting: string[], open: string[]): Mail {
  const held = rallyDeparture(o);
  const picks = j.departures.map((d) => `<li>${esc(depText(d))}</li>`).join("");
  const other = j.departures.filter((d) => !waiting.includes(d) && !open.includes(d));
  const share = shareBlock(o, "The more of you who book, the bigger the group discount for everyone. Know someone who&rsquo;d come?", "friend");
  const road = otr("While you wait, see the whole tour day by day.");
  const list = (ds: string[]) => ds.map(depShort).join("; ");
  const lines: string[] = [];
  if (open.length) lines.push(`<strong>${esc(list(open))} is ${esc(o.first)}&rsquo;s departure.</strong> We&rsquo;ve emailed you your own code separately. Go ahead and book with it whenever you&rsquo;re ready.`);
  if (waiting.length) lines.push(`<strong>${esc(list(waiting))} is ${esc(o.first)}&rsquo;s departure.</strong> We&rsquo;re setting up your own code and will email it to you soon. Then you can go ahead and book.`);
  if (other.length && held) lines.push(`<strong>${esc(list(other))}:</strong> ${esc(o.first)}&rsquo;s rally now travels on ${esc(depShort(held))}, so ${other.length === 1 ? "this date is" : "these dates are"} no longer part of it. You can still book any departure on your own at <a href="${SITE}/#book">route66pickleballtour.com</a>.`);
  else if (other.length) lines.push(`<strong>${esc(list(other))}: nothing to pay yet.</strong> The first of the rally&rsquo;s dates that anyone books becomes its one departure. Ready to go? Press Book this date on <a href="${esc(rallyUrl(o))}">the rally page</a> and we&rsquo;ll email you your own code.`);
  const html = layout(`<p>Hi ${esc(j.first)},</p>
<p>Thanks for joining ${esc(o.first)}&rsquo;s rally for the Route 66 Pickleball Tour. You picked:</p>
<ul>${picks}</ul>
${lines.map((l) => `<p>${l}</p>`).join("\n")}
<p>${rateLine(o)}</p>
${j.roommate ? `<p>You said you&rsquo;d like to see possible roommate matches. Matching starts as others on your departure book, and we&rsquo;ll check with you before we share your name with anyone.</p>\n` : ""}<p>Want to change your dates? Fill in the form on <a href="${esc(rallyUrl(o))}">the rally page</a> again with the same email, or just reply to this email.</p>
${share.html}
${road.html}`);
  const text = `Hi ${j.first},

Thanks for joining ${o.first}'s rally for the Route 66 Pickleball Tour. You picked:
${j.departures.map((d) => "- " + depText(d)).join("\n")}

${lines.map((l) => plain(l.replace(/<[^>]+>/g, ""))).join("\n\n")}

${plain(rateLine(o).replace(/<[^>]+>/g, ""))}
${j.roommate ? "\nYou said you'd like to see possible roommate matches. Matching starts as others on your departure book, and we'll check with you before we share your name with anyone.\n" : ""}
Want to change your dates? Fill in the form on the rally page again with the same email, or just reply: ${rallyUrl(o)}

${plain(share.text)}

${road.text}
`;
  return { to: j.email, subject: `You're on ${o.first}'s Route 66 rally`, html, text };
}

/** To the organizer each time someone signs up. */
export function orgCountEmail(o: Organizer, j: Join, t: Record<string, number>, isNew: boolean): Mail {
  const rows = Object.entries(t).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const rate = isRateRally(o);
  const ct = (n: number) => (rate ? `${n} signed up` : countText(n));
  const list = rows.map(([d, n]) => `<li>${esc(depText(d))}: <strong>${esc(ct(n))}</strong></li>`).join("");
  const who = `${esc(j.first)}${j.party === 2 ? " and one more" : ""}`;
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>${who} ${isNew ? "just joined" : "updated their dates on"} your rally.</p>
<p><strong>Where your group stands</strong></p>
<ul>${list || "<li>No departures picked yet.</li>"}</ul>
${rate ? `<p>${rateLine(o)}</p>\n` : ""}${shareBlock(o, "Keep it going:", "count").html}
<p><a href="${esc(orgPageUrl(o))}">Your own page</a> always has the latest count.</p>`);
  const text = `Hi ${o.first},

${j.first}${j.party === 2 ? " and one more" : ""} ${isNew ? "just joined" : "updated their dates on"} your rally.

Where your group stands:
${rows.map(([d, n]) => `- ${depText(d)}: ${ct(n)}`).join("\n") || "- No departures picked yet."}
${rate ? `\n${plain(rateLine(o).replace(/<[^>]+>/g, ""))}\n` : ""}
Your rally page: ${rallyUrl(o)}
Your own page: ${orgPageUrl(o)}
`;
  return { to: o.email, subject: `${j.first} ${isNew ? "joined" : "updated"} your Route 66 rally`, html, text };
}

/** To the organizer when a departure reaches 12 picks. */
export function orgReachedEmail(o: Organizer, dep: string, n: number): Mail {
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>${n} people have picked ${esc(depText(dep))}. Your group has reached ${GROUP_MIN}!</p>
<p>We&rsquo;re setting up your group code now. When it&rsquo;s ready, we&rsquo;ll email it to everyone who picked this departure, and they&rsquo;ll have 3 business days to book with a refundable deposit.</p>
<p>Keep sharing your page: more sign-ups make it likelier that ${GROUP_MIN} book in time.</p>
${shareBlock(o, "Share your rally page:", "reached").html}`);
  const text = `Hi ${o.first},

${n} people have picked ${depText(dep)}. Your group has reached ${GROUP_MIN}!

We're setting up your group code now. When it's ready, we'll email it to everyone who picked this departure, and they'll have 3 business days to book with a refundable deposit.

Your rally page: ${rallyUrl(o)}
`;
  return { to: o.email, subject: `Your Route 66 group reached ${GROUP_MIN} for ${depText(dep).split(",")[0]}`, html, text };
}

/** To the team when a departure reaches 12: make the code in the booking system, then send it from /rally-admin. */
export function teamReachedEmail(o: Organizer, dep: string, n: number, auto = false): Mail {
  const steps = auto
    ? `<p>${esc(o.first)}&rsquo;s group code (made on the Group Organizers sheet when the rally started) is being set up in the booking system and will go out on its own. Nothing to do unless ${esc(dep)} still shows as waiting on <a href="${adminUrl()}">the rally admin page</a> in an hour; then check column E of the Group Organizers tab.</p>`
    : `<p>Automatic codes are switched off (LEADER_HOOK_KEY isn&rsquo;t set), so this group is waiting. Nothing will go out until they&rsquo;re switched back on.</p>`;
  const stepsText = auto
    ? `${o.first}'s group code (made on the Group Organizers sheet when the rally started) is being set up in the booking system and will go out on its own. Nothing to do unless ${dep} still shows as waiting on ${adminUrl()} in an hour; then check column E of the Group Organizers tab.
`
    : `Automatic codes are switched off (LEADER_HOOK_KEY isn't set), so this group is waiting. Nothing will go out until they're switched back on.
`;
  const html = layout(`<p>${esc(o.name)}&rsquo;s rally has ${n} guests on ${esc(depText(dep))} (${esc(dep)}).</p>
${steps}
<p>Organizer: ${esc(o.name)}, ${esc(o.email)}, ${esc(o.phone)}. Rally page: <a href="${esc(rallyUrl(o))}">${esc(rallyUrl(o))}</a></p>`);
  const text = `${o.name}'s rally has ${n} guests on ${depText(dep)} (${dep}).

${stepsText}
Organizer: ${o.name}, ${o.email}, ${o.phone}
Rally page: ${rallyUrl(o)}
`;
  return { to: "", subject: `Rally reached ${GROUP_MIN}: ${o.name}, ${dep}`, html, text, reply_to: o.email };
}

/** To the team when an organizer signs up. */
export function teamNewOrgEmail(o: Organizer): Mail {
  const lines = [
    `Name: ${o.name}`, `Email: ${o.email}`, `Phone: ${o.phone}`,
    `Organizer's dates: ${orgDates(o).length ? orgDates(o).map(depText).join("; ") : "let friends decide"}`,
    `Own seat booked: ${o.booked || "not said"}`, `Friends expected: ${o.size || "not sure yet"}`,
    `Rally page message: ${o.message || "none"}`, `Rally page: ${rallyUrl(o)}`,
    `Program: ${isCodeRally(o) ? `one-code rally: code ${o.rally_code?.code ?? "?"} on ${rallyDeparture(o) || "?"}, ${STEP} steps per guest booking up to ${CAP}` : isRateRally(o) ? `rate rally (${STEP} steps per booking up to ${CAP}, a code for each person; ${rallyDeparture(o) ? `departure ${rallyDeparture(o)}` : "first date booked is the departure"})` : "12-guest rally (free seat)"}`,
  ];
  return {
    to: "", subject: `NEW GROUP ORGANIZER: ${o.name}`, reply_to: o.email,
    text: lines.join("\n") + "\n", html: layout(lines.map((l) => `<p style="margin:0 0 6px">${esc(l)}</p>`).join("")),
  };
}

/** To everyone who picked the departure, when the code goes out (and to anyone who picks it while it's open). */
export function codeEmail(o: Organizer, j: Join, dep: string, code: string, bookBy: string): Mail {
  if (o.groups[dep]?.short) return shortCodeEmail(o, j, dep, code);
  const share = shareBlock(o, "Want more friends along? They can still sign up from your group’s rally page as long as tickets for the departure last!", "code");
  const road = otr("Before you book, see the whole tour day by day.");
  const html = layout(`<p>Hi ${esc(j.first)},</p>
<p>${GROUP_MIN} or more people picked ${esc(depText(dep))}, so ${esc(o.first)}&rsquo;s group is on.</p>
<p>Your group code: <strong style="font-size:20px;letter-spacing:.05em">${esc(code)}</strong><br>Please keep it to yourself and don&rsquo;t post it. Anyone who books with it must sign up on ${esc(o.first)}&rsquo;s rally page first.</p>
<p><strong>Book by ${esc(niceDate(bookBy))}.</strong> Enter the code when you book to get the group price.</p>
<p>${btn("Book with the group code", `${rallyUrl(o)}#book-group`, "#D40000")}</p>
<ul>
<li>${esc(o.first)} can earn a free seat on the tour when people join the group.</li>
<li>Your deposit stays refundable while the group fills.</li>
<li>If the group doesn&rsquo;t reach ${GROUP_MIN} guest deposits by then, we&rsquo;ll email you, and you&rsquo;ll have 3 days to tell us whether you want to keep your booking. If we don&rsquo;t hear from you, we refund your deposit in full.</li>
<li>Once ${GROUP_MIN} have booked, the group is confirmed and deposits become non-refundable under our <a href="${BOOKING_TERMS}">booking terms</a>.</li>
</ul>
${j.roommate ? `<p>You asked about a roommate. Matching starts now, and we&rsquo;ll be in touch about possible matches. We&rsquo;ll check with you before we share your name with anyone.</p>\n` : ""}${share.html}
${road.html}`);
  const text = `Hi ${j.first},

${GROUP_MIN} or more people picked ${depText(dep)}, so ${o.first}'s group is on.

Your group code: ${code}
Please keep it to yourself and don't post it. Anyone who books with it must sign up on ${o.first}'s rally page first.

Book by ${niceDate(bookBy)}. Enter the code when you book to get the group price: ${rallyUrl(o)}#book-group

- ${o.first} can earn a free seat on the tour when people join the group.
- Your deposit stays refundable while the group fills.
- If the group doesn't reach ${GROUP_MIN} guest deposits by then, we'll email you, and you'll have 3 days to tell us whether you want to keep your booking. If we don't hear from you, we refund your deposit in full.
- Once ${GROUP_MIN} have booked, the group is confirmed and deposits become non-refundable under our booking terms: ${BOOKING_TERMS}
${j.roommate ? "\nYou asked about a roommate. Matching starts now, and we'll be in touch about possible matches. We'll check with you before we share your name with anyone.\n" : ""}
${plain(share.text)}

${road.text}
`;
  return { to: j.email, subject: `${o.first}'s group is on for ${depText(dep).split(",")[0]}`, html, text };
}

/** To the organizer when the code goes out. */
export function orgCodeSentEmail(o: Organizer, dep: string, sent: number, bookBy: string): Mail {
  if (o.groups[dep]?.short) return orgShortCodeSentEmail(o, dep, sent);
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>We&rsquo;ve emailed your group code to the ${sent} ${sent === 1 ? "person" : "people"} who picked ${esc(depText(dep))}. They have until ${esc(niceDate(bookBy))} to book.</p>
<p>A friendly nudge from you helps. When ${GROUP_MIN} have booked, the group is confirmed and we book your free seat.</p>
<p>Anyone new who signs up on <a href="${esc(rallyUrl(o))}">your rally page</a> and picks this departure gets the code right away.</p>`);
  const text = `Hi ${o.first},

We've emailed your group code to the ${sent} ${sent === 1 ? "person" : "people"} who picked ${depText(dep)}. They have until ${niceDate(bookBy)} to book.

A friendly nudge from you helps. When ${GROUP_MIN} have booked, the group is confirmed and we book your free seat.

Anyone new who signs up on your rally page and picks this departure gets the code right away: ${rallyUrl(o)}
`;
  return { to: o.email, subject: `Your group code went out for ${depText(dep).split(",")[0]}`, html, text };
}

const textOf = (h: string) => plain(h.replace(/<a href="([^"]+)">([^<]+)<\/a>/g, "$2 ($1)").replace(/<[^>]+>/g, ""));

/** Rate rallies: a person's own code (Mike, 18 Dec 2026). `j` is null for the organizer's. */
export function personCodeEmail(o: Organizer, j: Join | null, pc: PersonCode): Mail {
  const first = j ? j.first : o.first;
  const couple = (j?.party ?? 1) === 2;
  const share = shareBlock(o, j ? "Know someone who&rsquo;d come? Every booking adds to everyone&rsquo;s discount, yours included." : "Keep sharing your rally page. Every booking adds to everyone&rsquo;s discount, yours included:", "code");
  const road = otr("Before you book, see the whole tour day by day.");
  const bal = balanceDateText(pc.dep);
  const items = [
    `It works for ${couple ? "you and the person coming with you, in one booking" : "you"}, on ${esc(depShort(pc.dep))} only. Please keep it to yourself: everyone on ${j ? `${esc(o.first)}&rsquo;s` : "your"} rally gets a code of their own.`,
    `It takes the group discount as it stands today. Every guest who books adds ${STEP} off per person for everyone, up to ${CAP} per person. ${launchOn() ? "It&rsquo;s one code per booking, so you can&rsquo;t use your rally code and our launch code together. It doesn&rsquo;t combine with any other code or offer either." : "It&rsquo;s one code per booking, so it doesn&rsquo;t combine with any other code or offer."}`,
    `You get the group&rsquo;s final discount before your balance is due. We count the bookings on the balance date${bal ? `, ${esc(bal)}` : ""}, and take whatever more the group earned off your booking then. So go ahead and book now: waiting won&rsquo;t get you more.`,
    `Your booking is an ordinary booking under our <a href="${BOOKING_TERMS}">booking terms</a>.`,
  ];
  const html = layout(`<p>Hi ${esc(first)},</p>
<p>${j ? `${esc(o.first)}&rsquo;s rally` : "Your rally"} travels together on ${esc(depText(pc.dep))}. Here&rsquo;s your own code to book with.</p>
<p>Your code: <strong style="font-size:20px;letter-spacing:.05em">${esc(pc.code)}</strong><br>It takes <strong>${usd(pc.amount)} off per person</strong> at checkout.</p>
<p>${btn("Book now with your code", `${rallyUrl(o)}#book-group`, "#D40000")}</p>
<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>
${j?.roommate ? `<p>You asked about a roommate. Matching starts now, and we&rsquo;ll be in touch about possible matches. We&rsquo;ll check with you before we share your name with anyone.</p>\n` : ""}${share.html}
${road.html}`);
  const text = `Hi ${first},

${j ? `${o.first}'s rally` : "Your rally"} travels together on ${depText(pc.dep)}. Here's your own code to book with.

Your code: ${pc.code}
It takes ${usd(pc.amount)} off per person at checkout.

Book now: ${rallyUrl(o)}#book-group

${items.map((i) => "- " + textOf(i)).join("\n")}
${j?.roommate ? "\nYou asked about a roommate. Matching starts now, and we'll be in touch about possible matches. We'll check with you before we share your name with anyone.\n" : ""}
${plain(share.text)}

${road.text}
`;
  return { to: j ? j.email : o.email, subject: `Your Route 66 code for ${depText(pc.dep).split(",")[0]}`, html, text };
}

/** Rate rallies: to the organizer when someone presses Book this date and the rally gets its one departure. */
export function orgRateLockedEmail(o: Organizer, dep: string, by: string): Mail {
  const who = by.toLowerCase() === o.email.toLowerCase() ? "You" : "Someone on your rally";
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>${who} asked to book ${esc(depText(dep))}, so that&rsquo;s now your rally&rsquo;s one departure. Your rally page shows only this date from now on.</p>
<p>Everyone who picked this date, you included, gets a code of their own by email and can go ahead and book. Anyone who signs up from now on gets their code when they do.</p>
<p>${rateLine(o)}</p>
${shareBlock(o, "Keep sharing your rally page. Every booking adds to everyone&rsquo;s discount:", "locked").html}`);
  const text = `Hi ${o.first},

${who} asked to book ${depText(dep)}, so that's now your rally's one departure. Your rally page shows only this date from now on.

Everyone who picked this date, you included, gets a code of their own by email and can go ahead and book. Anyone who signs up from now on gets their code when they do.

${plain(rateLine(o).replace(/<[^>]+>/g, ""))}

Your rally page: ${rallyUrl(o)}
`;
  return { to: o.email, subject: `Your Route 66 rally is going on ${depText(dep).split(",")[0]}`, html, text };
}

/** Rate rallies: to the team when personal codes have to be made by hand in WeTravel. */
export function teamPersonCodesEmail(o: Organizer, dep: string, codes: { name: string; pc: PersonCode }[], autoFailed = false): Mail {
  const lines = [
    `${o.name}'s rally (${o.slug}) travels on ${depText(dep)} (${dep}). ${codes.length === 1 ? "One person needs a code" : `${codes.length} people need codes`}.`,
    ...(autoFailed ? ["Automatic rally codes are on, but the club-kit Worker couldn't make these, so they need doing by hand."] : []),
    `Please make each one on that departure's WeTravel trip only, as a fixed amount per person, with the use limit shown:`,
    ...codes.map((c) => `${c.pc.code}: $${c.pc.amount} per person, use limit ${c.pc.uses} (${c.name})`),
    `Then press Codes made, send them for ${o.first}'s rally on the rally admin page (${adminUrl()}). That emails each person their code.`,
    `Rally page: ${rallyUrl(o)}`,
  ];
  return {
    to: "", subject: `Rally codes to make: ${o.name}, ${dep}`, reply_to: o.email,
    text: lines.join("\n\n") + "\n", html: layout(lines.map((l) => `<p>${esc(l)}</p>`).join("\n")),
  };
}

/** Version B of the code email (Mike, 17 Dec 2026): the daily seat check found fewer than 13 seats left on the departure
 *  before the rally reached 12. Same outcome as a rally that reached 12 ($500 off per person, this departure only),
 *  different words: first come, first served while seats remain. No book-by date and no refund promise. */
function shortCodeEmail(o: Organizer, j: Join, dep: string, code: string): Mail {
  const share = shareBlock(o, "Want more friends along? They can still sign up from your group&rsquo;s rally page and get the code while seats last.", "code");
  const road = otr("Before you book, see the whole tour day by day.");
  const html = layout(`<p>Hi ${esc(j.first)},</p>
<p>Seats on ${esc(depText(dep))} are going fast. Fewer than 13 are left, so ${esc(o.first)}&rsquo;s rally can&rsquo;t reach ${GROUP_MIN} before they&rsquo;re claimed.</p>
<p>You can still join the trip. Here&rsquo;s a code that takes $500 off per person for everyone in ${esc(o.first)}&rsquo;s rally.</p>
<p>Your group code: <strong style="font-size:20px;letter-spacing:.05em">${esc(code)}</strong><br>Please keep it to yourself and don&rsquo;t post it. Anyone who books with it must sign up on ${esc(o.first)}&rsquo;s rally page first.</p>
<p><strong>Seats are first come, first served.</strong> Enter the code when you book.</p>
<p>${btn("Book with the group code", `${rallyUrl(o)}#book-group`, "#D40000")}</p>
<ul>
<li>The code works on this departure only.</li>
<li>Your booking follows our standard <a href="${BOOKING_TERMS}">booking terms</a>.</li>
</ul>
${j.roommate ? `<p>You asked about a roommate. Matching starts now, and we&rsquo;ll be in touch about possible matches. We&rsquo;ll check with you before we share your name with anyone.</p>\n` : ""}${share.html}
${road.html}`);
  const text = `Hi ${j.first},

Seats on ${depText(dep)} are going fast. Fewer than 13 are left, so ${o.first}'s rally can't reach ${GROUP_MIN} before they're claimed.

You can still join the trip. Here's a code that takes $500 off per person for everyone in ${o.first}'s rally.

Your group code: ${code}
Please keep it to yourself and don't post it. Anyone who books with it must sign up on ${o.first}'s rally page first.

Seats are first come, first served. Enter the code when you book: ${rallyUrl(o)}#book-group

- The code works on this departure only.
- Your booking follows our standard booking terms: ${BOOKING_TERMS}
${j.roommate ? "\nYou asked about a roommate. Matching starts now, and we'll be in touch about possible matches. We'll check with you before we share your name with anyone.\n" : ""}
${plain(share.text)}

${road.text}
`;
  return { to: j.email, subject: `$500 off ${depText(dep).split(",")[0]} for ${o.first}'s rally`, html, text };
}

/** Version B of the organizer's code-sent email (see shortCodeEmail). */
function orgShortCodeSentEmail(o: Organizer, dep: string, sent: number): Mail {
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>Fewer than 13 seats are left on ${esc(depText(dep))}, so your rally can&rsquo;t reach ${GROUP_MIN} before they&rsquo;re claimed.</p>
<p>Your rally can still go. We&rsquo;ve emailed the ${sent} ${sent === 1 ? "person" : "people"} who picked this departure a code for $500 off per person. Seats are first come, first served, so a nudge from you helps.</p>
<p>Anyone new who signs up on <a href="${esc(rallyUrl(o))}">your rally page</a> gets the code right away.</p>`);
  const text = `Hi ${o.first},

Fewer than 13 seats are left on ${depText(dep)}, so your rally can't reach ${GROUP_MIN} before they're claimed.

Your rally can still go. We've emailed the ${sent} ${sent === 1 ? "person" : "people"} who picked this departure a code for $500 off per person. Seats are first come, first served, so a nudge from you helps.

Anyone new who signs up on your rally page gets the code right away: ${rallyUrl(o)}
`;
  return { to: o.email, subject: `Your rally's $500 code went out for ${depText(dep).split(",")[0]}`, html, text };
}

/** To the organizer when the team marks the group confirmed. */
export function orgConfirmedEmail(o: Organizer, dep: string, seats: number): Mail {
  const seatLine = seats >= 2
    ? "Your group earned two free seats. We&rsquo;ll be in touch to book them."
    : seats === 1
      ? `We&rsquo;ll be in touch to book your free seat. At ${SECOND_SEAT_AT} deposits, you earn a second one.`
      : "The two free organizer seats on this departure went to groups that filled first. We&rsquo;ll be in touch about your options.";
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>Your group for ${esc(depText(dep))} is confirmed: ${GROUP_MIN} or more have booked.</p>
<p>${seatLine}</p>
<p>Thanks for rallying your friends. See you on Route 66!</p>`);
  const text = `Hi ${o.first},

Your group for ${depText(dep)} is confirmed: ${GROUP_MIN} or more have booked.

${plain(seatLine)}

Thanks for rallying your friends. See you on Route 66!
`;
  return { to: o.email, subject: `Your Route 66 group is confirmed for ${depText(dep).split(",")[0]}`, html, text };
}

/** To everyone who got the code, when the team marks the group confirmed (Booking Terms 6.6 promise this email). */
export function guestConfirmedEmail(o: Organizer, j: Join, dep: string, bookBy?: string): Mail {
  const stillOpen = bookBy && Date.parse(bookBy) > Date.now();
  const html = layout(`<p>Hi ${esc(j.first)},</p>
<p>Good news: ${esc(o.first)}&rsquo;s group for ${esc(depText(dep))} is confirmed. ${GROUP_MIN} or more guests have booked.</p>
<p><strong>If you booked with the group code,</strong> you&rsquo;re going. From today your deposit is non-refundable, as our <a href="${BOOKING_TERMS}">booking terms</a> (section 6.6) explain. Your balance is due 75 days before departure.</p>
${stillOpen ? `<p><strong>Haven&rsquo;t booked yet?</strong> There&rsquo;s still time until ${esc(niceDate(bookBy!))}. ${btn("Book with the group code", `${rallyUrl(o)}#book-group`, "#D40000")}</p>` : ""}
<p>See you on Route 66!</p>`);
  const text = `Hi ${j.first},

Good news: ${o.first}'s group for ${depText(dep)} is confirmed. ${GROUP_MIN} or more guests have booked.

If you booked with the group code, you're going. From today your deposit is non-refundable, as our booking terms (section 6.6) explain: ${BOOKING_TERMS}
Your balance is due 75 days before departure.
${stillOpen ? `\nHaven't booked yet? There's still time until ${niceDate(bookBy!)}: ${rallyUrl(o)}#book-group\n` : ""}
See you on Route 66!
`;
  return { to: j.email, subject: `${o.first}'s group is confirmed for ${depText(dep).split(",")[0]}`, html, text };
}

/** To everyone who got the code, when the team closes the group because it didn't reach 12 deposits in time. */
export function guestClosedEmail(o: Organizer, j: Join, dep: string, keepBy: string): Mail {
  const html = layout(`<p>Hi ${esc(j.first)},</p>
<p>${esc(o.first)}&rsquo;s group for ${esc(depText(dep))} didn&rsquo;t reach ${GROUP_MIN} deposits in time, so the group won&rsquo;t go ahead on that date.</p>
<p><strong>If you paid a deposit with the group code,</strong> you can still go on this departure at the price you booked. Just reply to this email by ${esc(niceDate(keepBy))} to tell us you want to keep your booking. If we don&rsquo;t hear from you by then, we&rsquo;ll cancel your booking, refund everything you&rsquo;ve paid in full, and email you when it&rsquo;s done. Section 6.7 of our <a href="${BOOKING_TERMS}">booking terms</a> explains this.</p>
<p>Your other dates on ${esc(o.first)}&rsquo;s <a href="${esc(rallyUrl(o))}">rally page</a> still count, and you&rsquo;re welcome to book any departure on your own at <a href="${SITE}/#book">route66pickleballtour.com</a>.</p>
<p>Questions? Just reply, or call or text ${PHONE}.</p>`);
  const text = `Hi ${j.first},

${o.first}'s group for ${depText(dep)} didn't reach ${GROUP_MIN} deposits in time, so the group won't go ahead on that date.

If you paid a deposit with the group code, you can still go on this departure at the price you booked. Just reply to this email by ${niceDate(keepBy)} to tell us you want to keep your booking. If we don't hear from you by then, we'll cancel your booking, refund everything you've paid in full, and email you when it's done. Section 6.7 of our booking terms explains this: ${BOOKING_TERMS}

Your other dates on ${o.first}'s rally page still count (${rallyUrl(o)}), and you're welcome to book any departure on your own at ${SITE}/#book

Questions? Just reply, or call or text ${PHONE}.
`;
  return { to: j.email, subject: `${o.first}'s group for ${depText(dep).split(",")[0]} won't go ahead`, html, text };
}

/** To the organizer when the team closes a departure's group without confirming it. */
export function orgClosedEmail(o: Organizer, dep: string, told: number): Mail {
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>Your group for ${esc(depText(dep))} didn&rsquo;t reach ${GROUP_MIN} deposits by the booking deadline, so it won&rsquo;t go ahead on that date. We&rsquo;ve let the ${told} ${told === 1 ? "person" : "people"} who got your code know. Anyone who paid a deposit with it has 3 days to tell us whether they want to keep their booking, and anyone who doesn&rsquo;t reply gets a full refund.</p>
<p>Your rally page stays up, and your friends&rsquo; other dates still count. Questions? Just reply, or call or text ${PHONE}.</p>`);
  const text = `Hi ${o.first},

Your group for ${depText(dep)} didn't reach ${GROUP_MIN} deposits by the booking deadline, so it won't go ahead on that date. We've let the ${told} ${told === 1 ? "person" : "people"} who got your code know. Anyone who paid a deposit with it has 3 days to tell us whether they want to keep their booking, and anyone who doesn't reply gets a full refund.

Your rally page stays up, and your friends' other dates still count: ${rallyUrl(o)}
Questions? Just reply, or call or text ${PHONE}.
`;
  return { to: o.email, subject: `Your group for ${depText(dep).split(",")[0]} won't go ahead`, html, text };
}

/** Sign-in link for /rally-admin. */
export function adminLinkEmail(to: string, link: string): Mail {
  return {
    to, subject: "Your rally admin sign-in link",
    html: layout(`<p>Here&rsquo;s your sign-in link for the rally admin page. It works once, for 15 minutes.</p><p>${btn("Sign in", link, "#0135A4")}</p><p style="font-size:13px">If you didn&rsquo;t ask for this, you can ignore it.</p>`),
    text: `Your sign-in link for the rally admin page (works once, for 15 minutes):\n${link}\n\nIf you didn't ask for this, you can ignore it.\n`,
  };
}

/** Code rallies: the steps, shared by the kit email and the code-is-live email. */
function codeSteps(o: Organizer): string[] {
  const dep = rallyDeparture(o), code = esc(o.rally_code?.code ?? "");
  return [
    `Your rally travels together on ${esc(depText(dep))}. Your rally code is <strong>${code}</strong>. Anyone can book with it, from your rally page or straight from our site, and you can post it anywhere you like.`,
    `You&rsquo;ve already earned your group ${STEP} off per person, just by starting this rally. Every guest who books with ${code} adds another ${STEP} off per person for everyone, up to ${CAP} per person. We raise the code after each booking, and your rally page shows what it takes off right now.`,
    `There&rsquo;s no reason for anyone to wait. On the balance date, 75 days before departure${dep ? ` (${esc(balanceDateText(dep))})` : ""}, we count the bookings and take whatever more the group earned off each booking before the balance is due. Everyone ends up with the group&rsquo;s final discount.`,
    `Each booking is an ordinary booking under our <a href="${BOOKING_TERMS}">booking terms</a>, made whenever that person is ready, while seats last. There&rsquo;s no minimum group size. ${launchOn() ? "It&rsquo;s one code per booking, so the rally code and our launch code can&rsquo;t be used together, and it doesn&rsquo;t combine with any other code or offer." : "It&rsquo;s one code per booking, so it doesn&rsquo;t combine with any other code or offer."}`,
    ...(o.booked === "Yes" ? [`You told us you&rsquo;ve already booked this departure, so you don&rsquo;t need the code yourself. You get the group&rsquo;s final discount on your booking the same way. If you booked with our launch code, you keep that too, up to ${CAP} per person in all.`] : []),
  ];
}

/** Code rallies: the kit email. The code may not be live yet when it goes (automatic codes off): it then says so. */
function codeKitEmail(o: Organizer): Mail {
  const live = !!o.rally_code?.made_at, code = o.rally_code?.code ?? "";
  const share = shareBlock(o, "Send it to your friends now:", "kit");
  const road = otr("While your friends decide, show them the whole tour day by day.");
  const steps = codeSteps(o);
  const wait = live ? "" : `<p>Your code will work at checkout within a day. We&rsquo;ll email you the moment it does, so you may want to wait for that before sharing it.</p>`;
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>Your rally page is live: <a href="${esc(rallyUrl(o))}">${esc(rallyUrl(o))}</a>. It shows your note, your rally code, the group discount right now and a Book button for your departure.</p>
${wait}
${share.html}
<p><strong>Here&rsquo;s how it works</strong></p>
<ol>${steps.map((x) => `<li>${x}</li>`).join("\n")}</ol>
<p><strong>Your kit</strong></p>
<ul>
<li><a href="${esc(flyerUrl(o))}">Your printable flyer</a>, with your code and a QR code to your rally page.</li>
<li>Share images for Facebook, Instagram and Pinterest, on <a href="${esc(orgPageUrl(o))}">your own page</a>.</li>
<li>A ready-made post for Facebook, a club newsletter or a group chat:</li>
</ul>
<p style="background:#F7F5EE;border-left:4px solid #D40000;padding:10px 14px;white-space:pre-wrap">${esc(postText(o))}</p>
<p>The post leaves out a dollar amount, since the discount grows with every booking. Your rally page always shows the current one.</p>
<p><a href="${esc(orgPageUrl(o))}">Your own page</a> shows how many have booked with your code. Keep that link to yourself.</p>
${weeklyOn() ? `<p>Every Tuesday morning we&rsquo;ll email you where your group discount stands, with a postcard from the road. Your friends can sign up for the same update on your rally page. You can unsubscribe from any of them.</p>` : ""}
<p>Questions? Just reply to this email, or call or text ${PHONE}.</p>
${road.html}`);
  const text = `Hi ${o.first},

Your rally page is live: ${rallyUrl(o)}
It shows your note, your rally code (${code}), the group discount right now and a Book button for your departure.
${live ? "" : "\nYour code will work at checkout within a day. We'll email you the moment it does, so you may want to wait for that before sharing it.\n"}
${share.text}

How it works
${steps.map((x, i) => `${i + 1}. ${plain(x.replace(/<[^>]+>/g, ""))}`).join("\n")}
Booking terms: ${BOOKING_TERMS}

Your printable flyer: ${flyerUrl(o)}

Share images for Facebook, Instagram and Pinterest are on your own page (link below).

A ready-made post:
${postText(o)}

The post leaves out a dollar amount, since the discount grows with every booking. Your rally page always shows the current one.

Your own page (keep this link to yourself): ${orgPageUrl(o)}
${weeklyOn() ? "\nEvery Tuesday morning we'll email you where your group discount stands, with a postcard from the road. Your friends can sign up for the same update on your rally page. You can unsubscribe from any of them.\n" : ""}
Questions? Just reply, or call or text ${PHONE}.

${road.text}
`;
  return { to: o.email, subject: `Your Route 66 rally kit is ready: code ${code}`, html, text };
}

/** Code rallies: to the organizer when the code first works in WeTravel, if the kit went out before it did. */
export function rallyCodeLiveEmail(o: Organizer): Mail {
  const code = o.rally_code?.code ?? "", dep = rallyDeparture(o);
  const share = shareBlock(o, "Send it to your friends now:", "live");
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>Your rally code <strong>${esc(code)}</strong> works now. It takes <strong>${usd(currentRate(o))} off per person</strong> at checkout on ${esc(depText(dep))}, and it grows by ${STEP} per person with every guest who books with it, up to ${CAP}.</p>
${share.html}
<p>${btn("Book with your code", wetravelUrl(dep), "#D40000")}</p>
<p>Your rally page: <a href="${esc(rallyUrl(o))}">${esc(rallyUrl(o))}</a></p>
<p>Questions? Just reply to this email, or call or text ${PHONE}.</p>`);
  const text = `Hi ${o.first},

Your rally code ${code} works now. It takes ${usd(currentRate(o))} off per person at checkout on ${plain(depText(dep))}, and it grows by ${STEP} per person with every guest who books with it, up to ${CAP}.

${share.text}

Book with your code: ${wetravelUrl(dep)}
Your rally page: ${rallyUrl(o)}

Questions? Just reply, or call or text ${PHONE}.
`;
  return { to: o.email, subject: `Your rally code ${code} works now`, html, text };
}

/** Code rallies: to the team, to make the rally's code or change its amount in WeTravel by hand. */
export function teamRallyCodeEmail(o: Organizer, dep: string, amount: number, autoFailed = false): Mail {
  const code = o.rally_code?.code ?? "", made = !!o.rally_code?.made_at;
  const lines = [
    autoFailed ? "The Worker couldn't do this automatically, so it needs doing by hand." : "Automatic codes are off, so this needs doing by hand.",
    made
      ? `In WeTravel, on the trip for ${depText(dep)}: delete the discount ${code} and add it again at $${amount} per person off, no use limit. Publish the trip.`
      : `In WeTravel, on the trip for ${depText(dep)}: add the discount ${code} at $${amount} per person off, no use limit. Publish the trip.`,
    `Then press "Code is live" for ${o.name} in rally admin${made ? "" : ", which emails the organizer that the code works"}.`,
    `Rally page: ${rallyUrl(o)}`,
  ];
  return {
    to: "", subject: `RALLY CODE ${made ? "CHANGE" : "TO MAKE"}: ${code} to $${amount} pp (${o.name})`, reply_to: o.email,
    text: lines.join("\n") + "\n", html: layout(lines.map((l) => `<p style="margin:0 0 6px">${esc(l)}</p>`).join("")),
  };
}
