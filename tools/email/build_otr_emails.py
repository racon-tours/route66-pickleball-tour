#!/usr/bin/env python3
"""Build the On the Road emails in the Route 66 site's look (Mike, 7 Dec 2026).

Copy: tools/email/otr_copy.py. Photos, hotels and guide links: the city pages (tools/pages_data.py),
served as JPGs from /assets/email/ because email clients don't all show WebP.
Writes tools/email/out/otr-NN.html (one per MailerLite step) and out/preview.html (all of them).

    python3 tools/email/build_otr_emails.py
"""
import html, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "email"))
import pages_data as D  # noqa: E402
from otr_copy import EMAILS  # noqa: E402

SITE = "https://route66pickleballtour.com"
IMG = SITE + "/assets/email/"
OUT = ROOT / "tools" / "email" / "out"
CITY = {c["slug"]: c for c in D.CITIES}
GUIDE = json.loads((ROOT / "tools" / "guide_photos.json").read_text())
HERO_ALT = {
    "chicago": "The Route 66 BEGIN sign on Adams Street with the Willis Tower behind it",
    "st-louis": "The Gateway Arch and downtown St. Louis lit up at night across the Mississippi",
    "grand-lake": "Waterfalls in the woods near Shangri-La Resort on Grand Lake",
    "amarillo": "The spray-painted cars of Cadillac Ranch outside Amarillo",
    "albuquerque": "Hot-air balloons over Hotel Parq Central in Albuquerque",
    "flagstaff": "Looking up through towering ponderosa pines against a bright sky",
    "la-quinta": "The pool at La Quinta Resort & Club with the Santa Rosa Mountains behind",
    "santa-monica": "Santa Monica Pier and the Ferris wheel at sunset",
}
HERO_CREDIT = {"st-louis": "Photo: Daniel Schwen / CC BY-SA 4.0"}
EXTRA = {
    "blue-hole": "Two swimmers leaping into the Blue Hole in Santa Rosa, New Mexico",
    "comfort-hotel": "A landmark hotel lobby",
    "comfort-coach": "The motorcoach",
    "comfort-table": "Lunch on the road",
}

# Site palette and type (index.html :root)
RED, BLUE, INK, CREAM, TAN, OPTIC, GREEN, PARCH = "#D40000", "#0135A4", "#2E2925", "#FEEFD0", "#F0B478", "#E7FB20", "#04421D", "#F5DFA9"
F_HEAD = "'Passion One','Arial Black',Arial,sans-serif"
F_COND = "'Barlow Condensed','Arial Narrow',Arial,sans-serif"
F_SCRIPT = "'Yesteryear','Brush Script MT',cursive"
F_BODY = "'Atkinson Hyperlegible Next','Atkinson Hyperlegible',Arial,Helvetica,sans-serif"

e = lambda s: html.escape(s, quote=False)
ea = lambda s: html.escape(s, quote=True)


def p(text, size=17, color=INK, extra=""):
    return f'<p style="margin:0 0 16px;font-family:{F_BODY};font-size:{size}px;line-height:1.65;color:{color};{extra}">{e(text)}</p>'


def script_label(text, bg="#ffffff"):
    return (f'<span style="display:inline-block;font-family:{F_SCRIPT};font-size:26px;line-height:1.2;color:#000;'
            f'background:{bg};padding:2px 16px 4px;border-radius:22px;">{e(text)}</span>')


def eyebrow(text, color=BLUE, size=15):
    return (f'<div style="font-family:{F_COND};font-weight:600;font-size:{size}px;letter-spacing:2px;text-transform:uppercase;'
            f'color:{color};margin:0 0 6px;">{e(text)}</div>')


def h(text, size=34, color=RED, mb=12):
    return f'<h2 style="margin:0 0 {mb}px;font-family:{F_HEAD};font-weight:700;font-size:{size}px;line-height:1.05;color:{color};">{e(text)}</h2>'


def button(label, href, bg=OPTIC, fg=GREEN, radius=0, border=GREEN):
    # Bulletproof button: VML for Outlook, table elsewhere. Barlow Condensed caps like the site's .btn
    w = max(140, 14 * len(label) + 48)
    arc = "50%" if radius else "0%"
    return f'''<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="{ea(href)}" style="height:48px;v-text-anchor:middle;width:{w}px;" arcsize="{arc}" strokecolor="{border}" fillcolor="{bg}"><w:anchorlock/><center style="color:{fg};font-family:Arial,sans-serif;font-size:16px;font-weight:bold;letter-spacing:1px;">{e(label.upper())}</center></v:roundrect><![endif]--><!--[if !mso]><!--><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td bgcolor="{bg}" style="background:{bg};border-radius:{radius}px;border:2px solid {border};"><a href="{ea(href)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:{F_COND};font-weight:700;font-size:18px;letter-spacing:1.2px;text-transform:uppercase;color:{fg};text-decoration:none;border-radius:{radius}px;">{e(label)}</a></td></tr></table><!--<![endif]-->'''


def photo(src, alt, credit=None, href=None, radius=12):
    img = (f'<img src="{IMG}{src}" width="536" alt="{ea(alt)}" style="display:block;width:100%;max-width:536px;height:auto;'
           f'border:0;border-radius:{radius}px;">')
    if href:
        img = f'<a href="{ea(href)}" target="_blank" style="text-decoration:none;">{img}</a>'
    cap = (f'<div style="font-family:{F_BODY};font-size:11px;line-height:1.3;color:#6b5f52;margin:6px 2px 0;">{e(credit)}</div>'
           if credit else "")
    return img + cap


def city_photo(slug, kind):
    if kind == "hero":
        return f"{slug}.jpg", HERO_ALT[slug], HERO_CREDIT.get(slug)
    if kind == "hotel":
        g = GUIDE[f"{slug}-hotel"]
        return f"hotel-{slug}.jpg", g["alt"], g["credit"]
    return f"{kind}.jpg", EXTRA[kind], None


def paper_card(inner, bg="#FFF6E3", pad=22):
    # the site's .day-card / .note: paper, tan edge, soft shadow
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">'
            f'<tr><td style="background:{bg};border:2px solid {TAN};border-radius:18px;padding:{pad}px;'
            f'box-shadow:0 8px 18px rgba(120,70,20,.22);">{inner}</td></tr></table>')


def spacer(px):
    return f'<div style="height:{px}px;line-height:{px}px;font-size:{px}px;">&nbsp;</div>'


def stay_card(slug, hotel_ix):
    c = CITY[slug]
    name, addr, blurb = c["hotels"][hotel_ix]
    addr = addr.replace(" — westbound", "").replace(" — eastbound", "")
    url = f"{SITE}/cities/{slug}"
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:4px;">'
            f'<tr><td style="border-top:2px dashed rgba(150,100,50,.35);padding-top:14px;">'
            f'{eyebrow("Tonight’s hotel", BLUE, 13)}'
            f'<div style="font-family:{F_HEAD};font-size:22px;line-height:1.1;color:{RED};margin:0 0 4px;">{e(name)}</div>'
            f'<div style="font-family:{F_BODY};font-size:14px;line-height:1.5;color:{INK};font-weight:700;margin:0 0 4px;">{e(addr)}</div>'
            f'<div style="font-family:{F_BODY};font-size:14px;line-height:1.55;color:{INK};margin:0 0 12px;">{e(blurb)}</div>'
            f'<a href="{url}" target="_blank" style="font-family:{F_COND};font-weight:700;font-size:16px;letter-spacing:1px;'
            f'text-transform:uppercase;color:{BLUE};text-decoration:none;">{e(c["name"])} city guide &rarr;</a>'
            f'</td></tr></table>')


def day_section(day, sec):
    direction, heading, slug, kind, hix, paras = sec
    pill = f"{direction} · Day {day}"
    pill_html = (f'<span style="display:inline-block;background:{RED};color:{CREAM};border-radius:20px;padding:3px 14px;'
                 f'font-family:{F_COND};font-weight:600;font-size:15px;letter-spacing:1px;text-transform:uppercase;">{e(pill)}</span>')
    if kind == "pair":  # Day 11: both termini
        cells = ""
        for s, lab in (("santa-monica", "Westbound ends"), ("chicago", "Eastbound ends")):
            cells += (f'<td width="50%" valign="top" style="padding:0 6px;">'
                      f'<a href="{SITE}/cities/{s}" target="_blank"><img src="{IMG}{s}.jpg" width="256" alt="{ea(HERO_ALT[s])}" '
                      f'style="display:block;width:100%;height:auto;border:0;border-radius:12px;"></a>'
                      f'<div style="font-family:{F_COND};font-weight:600;font-size:14px;letter-spacing:1px;text-transform:uppercase;'
                      f'color:{BLUE};margin:8px 0 0;">{lab}</div>'
                      f'<div style="font-family:{F_HEAD};font-size:22px;color:{RED};">{e(CITY[s]["name"])}</div></td>')
        top = f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 -6px 16px;"><tr>{cells}</tr></table>'
        body = pill_html + spacer(14) + top + h("Home", 32) + "".join(p(x, 16) for x in paras)
        return paper_card(body)
    src, alt, credit = city_photo(slug, kind)
    c = CITY[slug]
    body = (photo(src, alt, credit, f"{SITE}/cities/{slug}") + spacer(16) + pill_html + spacer(10)
            + eyebrow(f'{c["name"]}, {c["state"]}' if c["name"] not in heading else c["state"]) + h(heading, 30)
            + "".join(p(x, 16) for x in paras) + stay_card(slug, hix))
    return paper_card(body)


def overview_block(ov):
    out = [h(ov["heading"], 32), p(ov["lede"])]
    for lead, text, img in ov["items"]:
        row = ""
        if img:
            row += photo(f"{img}.jpg", EXTRA[img]) + spacer(12)
        row += (f'<p style="margin:0;font-family:{F_BODY};font-size:16px;line-height:1.65;color:{INK};">'
                f'<span style="font-family:{F_HEAD};font-size:21px;line-height:1.1;color:{RED};display:block;margin-bottom:4px;">{e(lead)}</span>{e(text)}</p>')
        out.append(paper_card(row, pad=18) + spacer(18))
    out.append(p(ov["after"]))
    return "".join(out)


def build(em):
    day = em["day"]
    head_eyebrow = "Before Day 1" if day is None else f"Day {day} of 11"
    parts = []
    # Masthead: the site's blue sub-hero
    parts.append(
        f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">'
        f'<tr><td align="center" bgcolor="{BLUE}" style="background:{BLUE};border:2px solid {TAN};border-radius:32px;padding:30px 24px 32px;">'
        f'<a href="{SITE}" target="_blank"><img src="{SITE}/assets/route66-pickleball-tour-logo.png" width="76" height="80" alt="Route 66 Pickleball Tour" style="display:block;border:0;margin:0 auto 16px;"></a>'
        f'{script_label("On the Road")}'
        f'<div style="font-family:{F_COND};font-weight:600;font-size:15px;letter-spacing:2.5px;text-transform:uppercase;color:{CREAM};margin:16px 0 8px;">{e(head_eyebrow)}</div>'
        f'<h1 style="margin:0;font-family:{F_HEAD};font-weight:700;font-size:44px;line-height:1.02;color:#ffffff;">{e(em["title"])}</h1>'
        f'</td></tr></table>')
    parts.append(spacer(26))
    if day is None:
        parts.append(photo("route-infographic-1200.jpg", "Map of the Route 66 Pickleball Tour from Chicago to Santa Monica", None, f"{SITE}/#route") + spacer(22))
    parts.append(p("Hi {$name|default('there')},"))
    parts += [p(x) for x in em["intro"]]
    if em.get("overview"):
        parts.append(overview_block(em["overview"]))
    for sec in em["sections"]:
        parts.append(spacer(8) + day_section(day, sec) + spacer(22))
    parts += [p(x) for x in em["outro"]]
    if em.get("postcards"):
        parts.append(spacer(6) + paper_card(
            script_label("Stay in touch") + spacer(10) + h("Postcards from the Kitchen", 30)
            + p("If you'd like to keep hearing from us, our weekly newsletter arrives every Thursday. Here's what's in it:", 16)
            + "".join(f'<p style="margin:0 0 8px;font-family:{F_BODY};font-size:16px;line-height:1.55;color:{INK};">'
                      f'<span style="color:{RED};font-weight:700;">&bull;</span>&nbsp; {e(t)}</p>' for t in (
                          "Stories from the road: the hotels, the neighborhoods and the people who make the tour",
                          "Getting to know the tour directors",
                          "First to know when a departure is filling up"))
            + spacer(10) + button("Yes, send me Postcards from the Kitchen", f"{SITE}/?postcards=yes")
            + spacer(14) + p("If you'd rather not, there's nothing to do. This is the last email in the series.", 15)) + spacer(22))
    if em["tomorrow"]:
        parts.append(
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
            f'<td style="border-left:6px solid {RED};padding:4px 0 4px 16px;">{eyebrow("Tomorrow", RED, 15)}'
            f'<div style="font-family:{F_HEAD};font-size:24px;line-height:1.15;color:{INK};">{e(em["tomorrow"][0].upper() + em["tomorrow"][1:])}</div>'
            f'</td></tr></table>' + spacer(26))
    # Info session + book: the site's "live" and "book" blocks
    parts.append(paper_card(
        script_label("Every Tuesday, live") + spacer(10) + h("Come meet us on Tuesday.", 30)
        + p("Every Tuesday at 2pm Central we walk through the route live and answer your questions.", 16)
        + button("Save a seat", "https://pickle.tours/webinars/info-session")
        + spacer(22)
        + f'<div style="border-top:2px dashed rgba(150,100,50,.35);height:1px;line-height:1px;font-size:1px;">&nbsp;</div>' + spacer(18)
        + p("Every 2027 departure is on sale now.", 16, extra="font-weight:700;")
        + button("Choose your departure", f"{SITE}/#book", bg=RED, fg="#ffffff", radius=64, border=RED), bg=CREAM))
    parts.append(spacer(26) + p("Mike & Trina"))
    parts.append(SIGNATURE)
    body = "".join(parts)
    return TEMPLATE.replace("%%TITLE%%", e(em["title"])).replace("%%BODY%%", body)


# The pickle.tours Gmail signature with the 888 line (Mike, 2 Dec 2026) — unchanged from the live emails
SIGNATURE = '''<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td style="padding-top:8px;"><table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;font-family:-apple-system,'Helvetica Neue',Helvetica,Arial,sans-serif;"><tr><td valign="middle" style="padding:0 16px 0 0;"><a href="https://route66pickleballtour.com" style="text-decoration:none;"><img src="https://pickle.tours/brand/r66-shield-email.png" width="109" height="120" alt="Route 66 Pickleball Tour" style="display:block;width:109px;height:120px;border:0;"></a></td><td valign="middle" style="padding:0 0 0 16px;border-left:2px solid #04421D;"><div style="font-size:15px;line-height:20px;font-weight:600;color:#022A11;">Mike Nichols</div><div style="height:6px;line-height:6px;font-size:6px;">&nbsp;</div><div style="font-size:13px;line-height:19px;color:#022A11;"><a href="mailto:mike@pickle.tours" style="color:#04421D;text-decoration:none;">mike@pickle.tours</a>&nbsp; &middot; &nbsp;<a href="tel:+18887743465" style="color:#04421D;text-decoration:none;">1&#8209;888&#8209;774&#8209;DINK</a></div><div style="font-size:12px;line-height:17px;"><a href="https://route66pickleballtour.com" style="color:#5B6B62;text-decoration:none;">Route&nbsp;66 Pickleball Tour</a></div><div style="height:12px;line-height:12px;font-size:12px;">&nbsp;</div><a href="https://pickle.tours" style="text-decoration:none;"><img src="https://pickle.tours/brand/pickledottours-wordmark-green.png" width="200" height="51" alt="Pickle Dot Tours" style="display:block;width:200px;height:51px;border:0;"></a></td></tr></table></td></tr></table>'''

TEMPLATE = f'''<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="x-apple-disable-message-reformatting">
<title>%%TITLE%%</title>
<!--[if !mso]><!--><link href="https://fonts.googleapis.com/css2?family=Passion+One:wght@700&family=Barlow+Condensed:wght@600;700&family=Atkinson+Hyperlegible+Next:wght@400;700&family=Yesteryear&display=swap" rel="stylesheet"><!--<![endif]-->
<style>
  body{{margin:0;padding:0;background:{PARCH};}}
  img{{border:0;outline:none;text-decoration:none;}}
  a[x-apple-data-detectors]{{color:inherit!important;text-decoration:none!important;}}
  @media (max-width:620px){{ .wrap-pad{{padding:16px 10px!important;}} h1{{font-size:36px!important;}} }}
</style>
</head>
<body style="margin:0;padding:0;background:{PARCH};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{PARCH}" style="background:{PARCH} url({SITE}/assets/email/parchment.jpg) center top repeat-y;">
<tr><td align="center" class="wrap-pad" style="padding:28px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
<tr><td style="padding:0 16px;">
%%BODY%%
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;"><tr><td style="border-top:2px dashed rgba(150,100,50,.35);padding-top:16px;font-family:{F_BODY};font-size:13px;line-height:1.6;color:#5a4e43;">
<strong>Pickle Dot Tours</strong><br>4303 McPherson Avenue, St. Louis<br>United States of America<br><br>
You received this email because you signed up on our website or made a purchase from us.<br>
<a href="{{$unsubscribe}}" style="color:{RED};text-decoration:underline;">Unsubscribe</a>
</td></tr></table>
</td></tr></table>
</td></tr></table>
</body>
</html>'''


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    frames = []
    for em in EMAILS:
        doc = build(em)
        f = OUT / f"otr-{em['step'] + 1:02d}.html"
        f.write_text(doc, encoding="utf-8")
        frames.append(f'<h3 style="font-family:sans-serif">{f.name}</h3><iframe src="{f.name}" style="width:680px;height:1400px;border:1px solid #ccc"></iframe>')
        print(f.name, len(doc))
    (OUT / "preview.html").write_text("<html><body>" + "".join(frames) + "</body></html>")


if __name__ == "__main__":
    main()
