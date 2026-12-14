/** The rally program's emails. Wording follows the rally page preview Mike reviewed on 13 Dec 2026. No tour prices. */
import {
  Organizer, Join, Mail, SITE, GROUP_MIN, SECOND_SEAT_AT, esc, depText, niceDate, rallyUrl, orgPageUrl, flyerUrl,
  tagged, shareText, postText, base,
} from "./rally.mts";

const BOOKING_TERMS = "https://pickle.tours/booking-terms";
const PHONE = "1-888-774-DINK";

function layout(inner: string): string {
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

/** To the organizer, right after the groups form. */
export function kitEmail(o: Organizer): Mail {
  const share = shareBlock(o, "Send it to your friends now:", "kit");
  const road = otr("While your friends sign up, see the whole tour day by day.");
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>Your rally page is live: <a href="${esc(rallyUrl(o))}">${esc(rallyUrl(o))}</a>. It shows your note at the top, then lets friends tick every 2027 departure they could make.</p>
${share.html}
<p><strong>Here&rsquo;s how it works from here</strong></p>
<ol>
<li>Friends sign up on your page and pick their dates. Nothing to pay until your group reaches ${GROUP_MIN} or more, and we&rsquo;ll email everyone when that happens.</li>
<li>When ${GROUP_MIN} people pick the same departure, everyone who picked it gets your group code and has 10 days to book with a refundable deposit.</li>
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
It shows your note at the top, then lets friends tick every 2027 departure they could make.

${share.text}

How it works from here
1. Friends sign up on your page and pick their dates. Nothing to pay until your group reaches ${GROUP_MIN} or more, and we'll email everyone when that happens.
2. When ${GROUP_MIN} people pick the same departure, everyone who picked it gets your group code and has 10 days to book with a refundable deposit.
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

/** To an organizer who already has a page and filled in the form again. */
export function kitAgainEmail(o: Organizer): Mail {
  const m = kitEmail(o);
  return { ...m, subject: "Your Route 66 rally page (again)" };
}

/** To a friend, right after Count me in. */
export function friendEmail(o: Organizer, j: Join, already: string[]): Mail {
  const picks = j.departures.map((d) => `<li>${esc(depText(d))}</li>`).join("");
  const share = shareBlock(o, "The more who sign up, the sooner the group is on. Know someone who&rsquo;d come?", "friend");
  const road = otr("While you wait, see the whole tour day by day.");
  const pending = already.length
    ? `<p>${already.map((d) => esc(depText(d))).join("; ")} ${already.length === 1 ? "has" : "have"} already reached ${GROUP_MIN}. We&rsquo;re setting up the group code and will email it to you.</p>`
    : "";
  const html = layout(`<p>Hi ${esc(j.first)},</p>
<p>Thanks for joining ${esc(o.first)}&rsquo;s rally for the Route 66 Pickleball Tour. ${esc(o.first)} can earn a free seat on the tour when people join the group. You picked:</p>
<ul>${picks}</ul>
<p><strong>Nothing to pay until your group reaches ${GROUP_MIN} or more, and we&rsquo;ll email you when that happens.</strong></p>
${pending}
<p>Then you&rsquo;ll get ${esc(o.first)}&rsquo;s group code and have 10 days to book at the group price with a refundable deposit. Once ${GROUP_MIN} have booked, the group is confirmed.</p>
${j.roommate ? `<p>You said you&rsquo;d like to see possible roommate matches. Matching starts once the group is on and deposits open, and we&rsquo;ll check with you before we share your name with anyone.</p>\n` : ""}<p>Want to change your dates? Fill in the form on <a href="${esc(rallyUrl(o))}">the rally page</a> again with the same email, or just reply to this email.</p>
${share.html}
${road.html}`);
  const text = `Hi ${j.first},

Thanks for joining ${o.first}'s rally for the Route 66 Pickleball Tour. ${o.first} can earn a free seat on the tour when people join the group. You picked:
${j.departures.map((d) => "- " + depText(d)).join("\n")}

Nothing to pay until your group reaches ${GROUP_MIN} or more, and we'll email you when that happens.
${already.length ? `\n${already.map(depText).join("; ")} already reached ${GROUP_MIN}. We're setting up the group code and will email it to you.\n` : ""}
Then you'll get ${o.first}'s group code and have 10 days to book at the group price with a refundable deposit. Once ${GROUP_MIN} have booked, the group is confirmed.
${j.roommate ? "\nYou said you'd like to see possible roommate matches. Matching starts once the group is on and deposits open, and we'll check with you before we share your name with anyone.\n" : ""}
Want to change your dates? Fill in the form on the rally page again with the same email, or just reply.

${plain(share.text)}

${road.text}
`;
  return { to: j.email, subject: `You're on ${o.first}'s Route 66 rally`, html, text };
}

/** To the organizer each time someone signs up. */
export function orgCountEmail(o: Organizer, j: Join, t: Record<string, number>, isNew: boolean): Mail {
  const rows = Object.entries(t).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const list = rows.map(([d, n]) => `<li>${esc(depText(d))}: <strong>${n}</strong> of ${GROUP_MIN}</li>`).join("");
  const who = `${esc(j.first)}${j.party === 2 ? " and one more" : ""}`;
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>${who} ${isNew ? "just joined" : "updated their dates on"} your rally.</p>
<p><strong>Where your group stands</strong></p>
<ul>${list || "<li>No departures picked yet.</li>"}</ul>
${shareBlock(o, "Keep it going:", "count").html}
<p><a href="${esc(orgPageUrl(o))}">Your own page</a> always has the latest count.</p>`);
  const text = `Hi ${o.first},

${j.first}${j.party === 2 ? " and one more" : ""} ${isNew ? "just joined" : "updated their dates on"} your rally.

Where your group stands:
${rows.map(([d, n]) => `- ${depText(d)}: ${n} of ${GROUP_MIN}`).join("\n") || "- No departures picked yet."}

Your rally page: ${rallyUrl(o)}
Your own page: ${orgPageUrl(o)}
`;
  return { to: o.email, subject: `${j.first} ${isNew ? "joined" : "updated"} your Route 66 rally`, html, text };
}

/** To the organizer when a departure reaches 12 picks. */
export function orgReachedEmail(o: Organizer, dep: string, n: number): Mail {
  const html = layout(`<p>Hi ${esc(o.first)},</p>
<p>${n} people have picked ${esc(depText(dep))}. Your group has reached ${GROUP_MIN}!</p>
<p>We&rsquo;re setting up your group code now. When it&rsquo;s ready, we&rsquo;ll email it to everyone who picked this departure, and they&rsquo;ll have 10 days to book with a refundable deposit.</p>
<p>Keep sharing your page: more sign-ups make it likelier that ${GROUP_MIN} book in time.</p>
${shareBlock(o, "Share your rally page:", "reached").html}`);
  const text = `Hi ${o.first},

${n} people have picked ${depText(dep)}. Your group has reached ${GROUP_MIN}!

We're setting up your group code now. When it's ready, we'll email it to everyone who picked this departure, and they'll have 10 days to book with a refundable deposit.

Your rally page: ${rallyUrl(o)}
`;
  return { to: o.email, subject: `Your Route 66 group reached ${GROUP_MIN} for ${depText(dep).split(",")[0]}`, html, text };
}

/** To the team when a departure reaches 12: make the code in Tour Amigo, then send it from /rally-admin. */
export function teamReachedEmail(o: Organizer, dep: string, n: number, auto = false): Mail {
  const steps = auto
    ? `<p>The group code is being made in Tour Amigo automatically and will go out on its own. Nothing to do unless ${esc(dep)} still shows as waiting for its code on <a href="${base()}/rally-admin">the rally admin page</a> tomorrow; then make the code by hand, enter it there and press Send.</p>`
    : `<ol><li>Make the group code for this departure in Tour Amigo.</li>
<li>Open <a href="${base()}/rally-admin">the rally admin page</a>, enter the code beside ${esc(dep)} and press Send.</li></ol>`;
  const stepsText = auto
    ? `The group code is being made in Tour Amigo automatically and will go out on its own. Nothing to do unless ${dep} still shows as waiting for its code on ${base()}/rally-admin tomorrow; then make the code by hand, enter it there and press Send.
`
    : `1. Make the group code for this departure in Tour Amigo.
2. Open ${base()}/rally-admin, enter the code beside ${dep} and press Send.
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
    `Departure hoped for: ${o.departure_pref ? depText(o.departure_pref) : "let friends decide"}`,
    `Own seat booked: ${o.booked || "not said"}`, `Friends expected: ${o.size || "not sure yet"}`,
    `Rally page message: ${o.message || "none"}`, `Rally page: ${rallyUrl(o)}`,
  ];
  return {
    to: "", subject: `NEW GROUP ORGANIZER: ${o.name}`, reply_to: o.email,
    text: lines.join("\n") + "\n", html: layout(lines.map((l) => `<p style="margin:0 0 6px">${esc(l)}</p>`).join("")),
  };
}

/** To everyone who picked the departure, when the code goes out (and to anyone who picks it while it's open). */
export function codeEmail(o: Organizer, j: Join, dep: string, code: string, bookBy: string): Mail {
  const share = shareBlock(o, "Want more friends along? They can still sign up from your group’s rally page as long as tickets for the departure last!", "code");
  const road = otr("Before you book, see the whole tour day by day.");
  const html = layout(`<p>Hi ${esc(j.first)},</p>
<p>${GROUP_MIN} or more people picked ${esc(depText(dep))}, so ${esc(o.first)}&rsquo;s group is on.</p>
<p>Your group code: <strong style="font-size:20px;letter-spacing:.05em">${esc(code)}</strong><br>Please keep it to yourself and don&rsquo;t post it. Anyone who books with it must sign up on ${esc(o.first)}&rsquo;s rally page first.</p>
<p><strong>Book by ${esc(niceDate(bookBy))}.</strong> Enter the code when you book to get the group price.</p>
<p>${btn("Book with the group code", `${SITE}/#book`, "#D40000")}</p>
<ul>
<li>${esc(o.first)} can earn a free seat on the tour when people join the group.</li>
<li>Your deposit stays refundable while the group fills.</li>
<li>If the group doesn&rsquo;t reach ${GROUP_MIN} guest deposits by then, all deposits are refunded.</li>
<li>Once ${GROUP_MIN} have booked, the group is confirmed and deposits become non-refundable under our <a href="${BOOKING_TERMS}">booking terms</a>.</li>
</ul>
${j.roommate ? `<p>You asked about a roommate. Matching starts now, and we&rsquo;ll be in touch about possible matches. We&rsquo;ll check with you before we share your name with anyone.</p>\n` : ""}${share.html}
${road.html}`);
  const text = `Hi ${j.first},

${GROUP_MIN} or more people picked ${depText(dep)}, so ${o.first}'s group is on.

Your group code: ${code}
Please keep it to yourself and don't post it. Anyone who books with it must sign up on ${o.first}'s rally page first.

Book by ${niceDate(bookBy)}. Enter the code when you book to get the group price: ${SITE}/#book

- ${o.first} can earn a free seat on the tour when people join the group.
- Your deposit stays refundable while the group fills.
- If the group doesn't reach ${GROUP_MIN} guest deposits by then, all deposits are refunded.
- Once ${GROUP_MIN} have booked, the group is confirmed and deposits become non-refundable under our booking terms: ${BOOKING_TERMS}
${j.roommate ? "\nYou asked about a roommate. Matching starts now, and we'll be in touch about possible matches. We'll check with you before we share your name with anyone.\n" : ""}
${plain(share.text)}

${road.text}
`;
  return { to: j.email, subject: `${o.first}'s group is on for ${depText(dep).split(",")[0]}`, html, text };
}

/** To the organizer when the code goes out. */
export function orgCodeSentEmail(o: Organizer, dep: string, sent: number, bookBy: string): Mail {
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

/** Sign-in link for /rally-admin. */
export function adminLinkEmail(to: string, link: string): Mail {
  return {
    to, subject: "Your rally admin sign-in link",
    html: layout(`<p>Here&rsquo;s your sign-in link for the rally admin page. It works once, for 15 minutes.</p><p>${btn("Sign in", link, "#0135A4")}</p><p style="font-size:13px">If you didn&rsquo;t ask for this, you can ignore it.</p>`),
    text: `Your sign-in link for the rally admin page (works once, for 15 minutes):\n${link}\n\nIf you didn't ask for this, you can ignore it.\n`,
  };
}
