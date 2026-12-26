# Pickle Dot Tours — Route 66 Pickleball Tour (marketing site)

Phase 1 static marketing site + waitlist for the Pickle Dot Tours Route 66 pickleball product.
Live at https://route66pickleballtour.com

## Stack
- Pure static HTML/CSS/JS, no build step
- One Netlify Function, `netlify/functions/waitlist.mts`, serves `POST /api/waitlist`:
  it adds the visitor to MailerLite (group "Pickle Dot Tours — Route 66 Waitlist") with
  skill level / direction / seat type stored as custom fields, then redirects to `thanks.html`
- `thanks.html` is the post-submit page; `?status=error` shows a fallback line if MailerLite was unreachable

## Environment variables (Netlify → Project configuration → Environment variables)
| Key | Value |
|---|---|
| `MAILERLITE_API_KEY` | MailerLite API token (secret) |
| `MAILERLITE_GROUP_ID` | `202160777372632936` — Route 66 Waitlist group |

## Not served
The whole repo is published, so `netlify.toml` answers 404 for `/tools`, `/netlify`, `/node_modules`, this README and the package files
(Mike, 24 Dec 2026: yes). Add a rule there for any new non-page folder.

## Deploy
**Continuous deployment.** Netlify builds every push to `main` on
`github.com/racon-tours/route66-pickleball-tour`; branches get deploy previews.
Do not `netlify deploy` by hand — commit and push instead, from whichever Mac you're on.

Local check: `netlify dev` (needs the env vars above in `.env` or `netlify env:import`).

## Phase 2 (booking)
Replace the waitlist section CTA with the Bokun booking widget embed; everything else stays.

## Travel advisors
The advisor page and registration were retired on 10 Dec 2026 (Mike). Advisors reach us by email;
https://pickle.tours/advisors now redirects to https://pickle.tours/contact. The advisor-signup function was removed.

## Club affiliate links
Pickleball clubs refer members with a code (`<CLUB>500`, e.g. `ABQE500`; never "MEMBER", never "FAM", which travel advisors read as a familiarization trip).
Clubs do **not** get a web page (dropped 3 Nov 2026). Each club gets a short link, `/<slug>`, that forwards (302) to the
home page with GA tags: `utm_source=<slug>&utm_medium=club&utm_campaign=club-referral&utm_content=<CODE>`. In GA4, filter
session medium = `club`. The home page keeps the code for the visit and sends it with a waitlist signup, so MailerLite
tags that subscriber with `referral_club`.

| Path | What |
|---|---|
| `/clubs/register` | **Self-serve sign-up** (from the MailerLite welcome email, `?email=` prefills): one short name → link + code, club address/contact, agreement. Hawaii (`CLUB_BLOCKED_STATES`) is turned away and Mike is emailed to follow up; States in `CLUB_HELD_STATES` (none now — Florida cleared 19 Nov 2026) register but stay on hold — link off, no kit — until `clubs.py release <STATE>` on the Mac. Opens a Trello card in Club Affiliates → Active and emails Mike. |
| `/join/<token>` | Outreach sign-up (clubs Mike emailed first): A club link, B code, C agreement, D MailerLite opt-in |
| `/club-preview/<token>` | Forwards to `/join/<token>` (older outreach emails link here) |
| `/<slug>` | Club short link (clubs that finished sign-up, plus `MANUAL_LINKS` in `netlify/lib/clubs.mts` for clubs set up by hand) |
| `/api/club-admin` | Mac pipeline only (`~/dev/pickle-ops/clubs/clubs.py`) |
| `/club-terms.html` | Club Referral Agreement (counsel signed off, Nov 2026) |

**Onboarding:** club registers → card in Active → Claude adds the Tour Amigo partner and code (club-partner-onboarding skill) and moves the card to Onboarded → the Mac sync emails the kit (flyer, newsletter graphic, link, code).

The code itself (the $500 discount) lives in Tour Amigo as a Tour Commercial Rule; the link only does tracking.

Data lives in Netlify Blobs: store `clubs` in production, `clubs-preview` everywhere else.
Code: `netlify/lib/` (data + page templates), `netlify/functions/club-*.mts`.

Env vars: `CLUB_ADMIN_KEY_SHA256` (comma-separated fingerprints of the keys in `~/.config/racon/club-admin.secret` on each Mac),
`CLUB_REGISTRATION_OPEN=true` to open sign-up in production (leave unset until the agreement is final),
optional `CLUB_DISCOUNT_TEXT` (default "$500 per player").

## Info session page (`/info-session`)
Built by `tools/build_pages.py` (`info_session_page()`). Top half: the Tuesday registration widget from
pickle.tours/webinars/widget.js (kind `info-session`). Bottom half: past sessions from
`GET /api/webinar?kind=info-session&past=1`, which lists the series' Zoom cloud recordings from the last six months.
**A recording appears only once its sharing is set to public in Zoom** (Recordings → Share), so nothing is published
without that switch. The Zoom app needs the `cloud_recording:read` scope; a session re-hosted elsewhere (e.g. YouTube)
can be added to `YOUTUBE` in `netlify/functions/webinar.mts`.

## Gift certificates (`/gift`)
Printable card inserts and stocking stuffers (Mike, 22 Dec 2026). Static page `gift.html`, files in `assets/gift/`. The QR code on
every certificate opens the home page with `utm_source=gift_certificate&utm_medium=qr&utm_campaign=r66_2027_gift&utm_content=<design>_<wording>_<size>`,
so the home page must keep working at `/`. Printed codes can't be changed.
Since 22 Dec 2026 (Mike) the page carries the shared menu, footer, launch banner, sticky bar and pricing pop-up, plus the On the Road and Zoom
sections copied from `availability.html`; a change to those on the other pages must be made in `gift.html` too.

## Pricing and availability pop-up (LIVE since 21 Dec 2026, Mike's plan)

Went live 21 Dec 2026 12:30 PM CT on Mike's "Put it all live". If tools/build_pages.py rewrites sitemap.xml, keep the /availability line.

Mike's plan (Trello, 00 - Big Rocks, 21 Dec 2026): pop-up headline "Get current pricing and availability sent to your
inbox right now.", no subtitle; double opt-in; the email holds no prices, only a "Tour Prices & Availability" button
to /availability; confirming joins Postcards from the Kitchen; no On the Road sign-up.

- `assets/availability-popup.js`: the pop-up. Shows 10 seconds after load at most (Mike, 23 Dec 2026). `LIVE = false` hides it; `?avail=preview` on any page shows it.
- The pop-up never runs on /availability (Mike, 23 Dec 2026): that page shows the prices itself. Readers confirming from the email still land there.
  Its thanks page sends Meta `CompleteRegistration`; other sign-ups send `Lead`.
- `/api/waitlist` kind=availability: saves the subscriber with field `avail_link` = /availability?c=<signed id>,
  then (re)joins MailerLite group "Availability email (site popup)", whose automation sends the email.
- `availability.html`, built by `tools/build_availability.py` from index.html (booking section, On the Road,
  Tuesday info session). Its script posts `c` to `/api/avail-confirm`, which adds the reader to Postcards from the Kitchen.
  noindex until it goes live (set INDEX = True in the build script, re-run, add to sitemap.xml).
- To go live: LIVE = true in the pop-up, INDEX = True and rebuild availability.html, turn on the MailerLite automation.

## Site-wide buttons (Mike, 24 Dec 2026)
- "Email me prices and dates": a link with `data-avail-open` opens the pop-up's own form (`assets/availability-popup.js`). It works after the pop-up was
  closed or used, and on pages where the pop-up never shows by itself. Not used on /availability.
- `assets/cta-clicks.js` counts button clicks in GA4 as `cta_click`, named by `data-cta` (Link ID). Give every new button a `data-cta`.
- The FAQ and /availability show Zoom before On the Road.

## Weekly rally updates: the Rally Report (live 21 Dec 2026 on Mike's yes, first issue Tue 29 Dec 2026)
Mike: "we need to let people subscribe to the rally page for weekly updates - rebrand the pftk email with the status of the
rally discount added. organizer subscribed by default."
- The status box shows how many people are subscribed to the rally's updates, the reader included (Mike, 21 Dec 2026).
- `lib/rally-weekly.mts` holds the list, the email and the switch (`RALLY_WEEKLY`). Sent by `rally-weekly` Tuesdays 7 am Central.
- "Not ready to book?" box on one-code rally pages posts to `/api/rally/updates`; unsubscribe links open `/api/rally/unsubscribe`.
- "From the road" comes from `lib/road-stops.mts` (word for word from the MASTER itinerary boards); the blog block from
  pickle.tours/blog/feed.xml, posts from the last 7 days only.
- The organizer's version leads with Share the rally and carries a message to copy and text to friends (Mike, 21 Dec 2026).
- Header art: pickle.tours/assets/email/header-rally-report.jpg. Posts for clubs carry `<category>club</category>` in the blog feed and are skipped.
- Test copies always have it on: `/rally-outbox?weekly=1` writes this week's issue to the test outbox.

## Coaches program (OPEN since 24 Dec 2026)
A coach brings a group on one departure: $500 off per person and $500 per person to the coach from the first seat; courts at 6, 12, 18 and 24 seats,
free seats at 12 and 24, a customized souvenir for the group at 18, featured coach at 24. Rules at the top of `netlify/lib/coach.mts`. Sign-up form and terms: `coaches.html` and
`coach-terms.html` in the pickle-tours repo.
- Opened by Mike 24 Dec 2026 ("1 yes. Counsel approved. Go"). Netlify `COACHES_OPEN=on` keeps it open; any other value closes sign-up and every coach page. Branch previews are always open and never send real email or make a real code.
- Sign-up makes `/coach/<slug>` (public page), `/kit`, `/flyer`, `/packet`, `/agreement`; the last four need the coach's private `?k=`
  (`/packet` opens to passengers once the team has sent it). Sign-up also keeps the code through the Worker, so a club, rally or ambassador can't take it.
- **The team works coaches on work.pickle.tours** (home page card, `#coaches`, `#k/<slug>`), through `/api/work/coaches` (`lib/coach-work.mts`):
  Approve and switch on (needs both boxes: certification checked, proof of insurance seen), Free seat is applied, Send the packet, Settle the count, Switch off,
  Delete sign-up (before approval only).
- The packet: the first send is a press; after that `coach-packets` runs daily and sends it to anyone who booked since. Once per person.
- Every promo piece carries Mike's line (24 Dec 2026): "Join Coach (name) in Chicago/LA on (date) for an 11-day pickleball adventure. Book with code (code) for our
  group price" (`promoLine` in `lib/coach.mts`), never a dollar amount. The disclosure stays on each piece.
  It sits under the headline, which stays: "Who's coming with me?" on the post and story, "Come play Route 66 with (first name)" on the flyer and page (Mike, same day).
- The public page pitches the tour, not the program (Mike, 24 Dec 2026): no court steps, seat counts or free seats on it.
  It says "our group code", has nothing under the Book button and no "westbound", and ends with On the Road and the Tuesday Zoom session
  (Mike, same day, instead of a weekly-update sign-up box).
- Disclosure on social: #ad, first in the caption and printed on the post and story, like ambassadors (Mike, 24 Dec 2026). Texts, email and the
  partnership line still say the coach earns a fee.
- Bookings are counted by the club-kit Worker through `/api/rally/booked`, like rally codes.

## Naming: La Quinta Resort & Club
Say "La Quinta Resort & Club" in full wherever the hotel is meant, not "La Quinta", which reads like the budget motel chain (Mike, 24 Dec 2026).
The city keeps its own name ("La Quinta, California", "Old Town La Quinta").

## Club sync (cloud since 24 Dec 2026)
Mike: "I want this entirely operable from the cloud asap", then "1. go". `club-sync` runs every 5 minutes and replaces the Mac mini's 15-minute job
(pickle-ops `clubs/clubs.py sync`). A club whose card is in **Declined** on Club Pipeline loses its link, and its address and code are free again; a confirmed
club's kit page is linked on its card once. Kits are no longer copied to Drive. It doesn't touch codes in WeTravel. If Trello doesn't answer, nothing changes and
one "Website problem" email goes out per hour. Code `lib/club-sync.mts`, tests `npx tsx --test "tools/tests/*.test.mjs"`.

**Club sign-ups go straight to work.pickle.tours** (same plan, step 3): `club-signup` saves the club with `meta.work = "waiting"` and knocks on
work.pickle.tours, which reads `/api/work/clubs`, saves the club and makes its Club Pipeline card. If it hasn't picked a sign-up up after 20 minutes,
`club-sync` makes the card from here, as before, and Mike gets an alert. Code: `netlify/lib/club-card.mts`.

