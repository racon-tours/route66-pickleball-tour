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

## Today's seats and prices pop-up (20 Dec 2026, switched off)
`assets/availability-popup.js` asks for an email and posts `kind=availability` to `/api/waitlist`. The function reads
every departure live from WeTravel's public trip data (`netlify/lib/availability.mts`: price per person for each room
type, and whether each room type is still open), writes one line per departure into the subscriber's MailerLite
fields `avail_r662701` … `avail_r662716` plus `avail_as_of` and `avail_otr_link`, then (re)joins the group
"Availability email (site popup)", whose automation "Today's seats and prices" sends the email. The email's On the
Road buttons go to `/api/otr-join` (one-button confirm page, then the On the Road group).

Switch: `LIVE = false` at the top of the pop-up file. While off it shows only on a page opened with `?avail=preview`.
To go live: set `LIVE = true` and turn on the MailerLite automation.
