#!/usr/bin/env python3
"""Build the city guides (/cities/<slug>), /itinerary, /westbound, /eastbound and /faq from tools/pages_data.py.

The look comes from index.html: its <style> block, nav, footer and analytics tag are reused, so
the new pages always match the home page. Run from the repo root:

    python3 tools/build_pages.py

Then commit the generated .html files with the data change. sitemap.xml is rewritten too.
"""
import html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import pages_data as D  # noqa: E402

SITE = "https://route66pickleballtour.com"
INDEX = (ROOT / "index.html").read_text(encoding="utf-8")
BASE_CSS = re.search(r"<style>(.*?)</style>", INDEX, re.S).group(1)
GTM_HEAD = re.search(r"<!-- Google Tag Manager -->.*?<!-- End Google Tag Manager -->", INDEX, re.S).group(0)
_m = re.search(r"<!-- Google Tag Manager \(noscript\) -->.*?<!-- End Google Tag Manager \(noscript\) -->", INDEX, re.S)
GTM_BODY = _m.group(0) if _m else """<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-M5XQRL26"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->"""
FOOTER = re.search(r'<footer class="pdt-foot">.*?</footer>', INDEX, re.S).group(0)
ORG = {"@type": "Organization", "@id": "https://pickle.tours/#org", "name": "Pickle Dot Tours", "url": "https://pickle.tours"}
SHARE_IMG = SITE + "/assets/route66-pickleball-tour-share.png"
BY_SLUG = {c["slug"]: c for c in D.CITIES}

e = lambda s: html.escape(s, quote=True)

EXTRA_CSS = """
  /* Inner pages in the home page's Route 66 design (Mike, 2 Dec 2026) */
  .sub-hero{padding:16px 32px 8px;max-width:1920px;margin:0 auto}
  .sub-hero > .wrap{position:relative;background:var(--blue);color:var(--cream);border-radius:48px;border:2px solid var(--tan);
    box-shadow:0 0 0 14px rgba(240,180,120,.25);padding:clamp(40px,5vw,80px) clamp(24px,5vw,80px);max-width:1728px}
  .sub-hero .label{display:inline-block;font-family:'Yesteryear',cursive;font-size:clamp(1.3rem,1.6vw,1.9rem);color:#000;background:#fff;
    padding:.05em .55em .1em;border-radius:40% 55% 45% 60%/60% 40% 55% 45%;line-height:1.2;margin-bottom:.6rem}
  .sub-hero h1{color:#fff;font-size:clamp(2.6rem,5vw,5.4rem);margin-bottom:.6rem}
  .sub-hero .state{font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.14em;font-size:clamp(1rem,1.2vw,1.4rem);margin-bottom:1.2rem;display:block;color:var(--tan)}
  .sub-hero .lede{max-width:46rem;color:var(--cream);font-size:clamp(1rem,1.2vw,1.35rem)}
  .crumbs{font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.12em;font-size:.95rem;margin-bottom:1.2rem}
  .crumbs a{color:var(--cream)}
  .guide{padding:clamp(40px,4vw,72px) 0}
  .guide .wrap{max-width:960px}
  .guide h2{font-size:clamp(2rem,3.4vw,3.4rem)}
  .stay{display:grid;grid-template-columns:1fr 1fr;gap:1.6rem;margin-bottom:1rem}
  .card{background:url(/assets/kimp/paper-plain.webp) center/cover;border-radius:16px;padding:1.3rem 1.5rem;box-shadow:0 8px 18px rgba(120,70,20,.22)}
  .card h3{font-size:clamp(1.4rem,1.7vw,1.9rem);color:var(--red);margin-bottom:.35rem}
  .card .where{font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.08em;font-size:1.05rem;color:var(--blue);display:block;margin-bottom:.4rem}
  .when dl div{display:grid;grid-template-columns:7.5rem 1fr;gap:.6rem;padding:.35rem 0;border-top:1px dashed rgba(150,100,50,.35)}
  .when dl div:first-child{border-top:0}
  .when dt{font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.08em;font-size:1.05rem;color:var(--blue)}
  .photos{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem;margin:1.6rem 0}
  .ph-slot{aspect-ratio:4/3;border:2px dashed var(--tan);border-radius:16px;display:flex;align-items:center;justify-content:center;text-align:center;padding:1rem;font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.1em;font-size:.95rem;color:var(--ink);background:rgba(255,240,210,.7)}
  .picks{margin-top:2.4rem}
  .picks h2{font-size:clamp(1.8rem,3vw,2.8rem);border-top:2px dashed rgba(150,100,50,.45);padding-top:1.2rem;margin-bottom:.8rem}
  .pick{padding:.9rem 0;border-bottom:1px dashed rgba(150,100,50,.35)}
  .pick h3{font-size:1.2rem;color:var(--ink);margin-bottom:.15rem;font-family:'Atkinson Hyperlegible Next',system-ui,-apple-system,'Segoe UI',sans-serif;font-weight:700}
  .pick .where{font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.08em;font-size:1rem;color:var(--blue);display:block;margin-bottom:.25rem}
  .tips{background:rgba(255,240,210,.85);border-left:8px solid var(--red);border-radius:12px;padding:1.2rem 1.5rem;margin:2rem 0}
  .tips h2,.tips h3{color:var(--red)}
  .checked{font-size:15px;color:var(--ink);opacity:.8;font-style:italic}
  .pager{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;border-top:2px dashed rgba(150,100,50,.45);padding-top:1.2rem;margin-top:2.6rem}
  .pager a{font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:1.15rem;text-decoration:none;color:var(--blue)}
  .pager a:hover{color:var(--red)}
  .cta-band{padding:clamp(48px,5vw,96px) 0;text-align:center}
  .cta-band h2{color:var(--red)}
  .btn.clay{background:var(--red);color:#fff;border-radius:64px;padding:.55em 1.6em}
  .btn.small{font-size:1rem}
  .days{margin-top:.5rem}
  .day{display:grid;grid-template-columns:9rem 1fr;gap:1.4rem;padding:1.4rem 1.5rem;margin-bottom:1.2rem;background:url(/assets/kimp/paper-plain.webp) center/cover;border-radius:16px;box-shadow:0 8px 18px rgba(120,70,20,.22)}
  .day .marker{font-family:'Barlow Condensed',sans-serif;font-weight:500;text-transform:uppercase;background:var(--red);color:var(--cream);border-radius:20px;padding:2px 12px;display:inline-block;font-size:1.05rem}
  .day .wd{display:block;font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.08em;font-size:.95rem;color:var(--ink);opacity:.8;margin-top:.4rem}
  .day .city{font-family:'Barlow Condensed',sans-serif;font-weight:500;text-transform:uppercase;color:var(--blue);font-size:clamp(1.05rem,1.2vw,1.4rem);display:block}
  .day .landmark{font-family:'Passion One','Arial Black',sans-serif;font-size:clamp(1.5rem,1.8vw,2.1rem);line-height:1.1;color:var(--red);display:block;margin:.2rem 0 .5rem}
  .day .play{display:inline-block;margin-top:.6rem;font-family:'Yesteryear',cursive;font-size:1.2rem;background:#fff;color:#000;padding:0 10px;border-radius:12px}
  .day ul{margin:.5rem 0 0 1.1rem;font-size:16px;color:var(--ink)}
  .day .guide-link{font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:1.05rem;color:var(--blue)}
  .faq .wrap{max-width:1100px}
  /* /itinerary overview (Mike, 2 Dec 2026) */
  .it-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.6rem;margin-top:1rem}
  .it-grid .card h2{font-size:clamp(1.8rem,2.6vw,2.6rem);color:var(--red);margin-bottom:.1rem}
  .it-list{list-style:none;margin:.8rem 0 1rem;padding:0}
  .it-list li{display:grid;grid-template-columns:5.6rem 1fr;gap:.8rem;padding:.55rem 0;border-top:1px dashed rgba(150,100,50,.35)}
  .it-list li:first-child{border-top:0}
  .it-list .marker{font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.06em;font-size:1rem;color:var(--blue)}
  .it-list .city{font-weight:700;display:block}
  .it-list .note{font-size:15px;color:var(--ink);opacity:.85}
  .rhythm{margin-top:2.4rem}
  .rhythm ul{margin:.6rem 0 0 1.2rem}
  .rhythm li{margin:.35rem 0}
  @media(max-width:760px){.it-grid{grid-template-columns:1fr}}
  @media(max-width:760px){.stay{grid-template-columns:1fr}.sub-hero{padding:8px 12px}.sub-hero > .wrap{border-radius:28px}}
  @media(max-width:620px){.day{grid-template-columns:1fr;gap:.6rem}}
"""


def nav():
    return """<nav class="topnav" aria-label="Main">
  <a class="brand" href="/" aria-label="Route 66 Pickleball Tour home"><img src="/assets/route66-pickleball-tour-logo.png" alt="" width="76" height="80"></a>
  <div class="menu">
    <a href="/#route">The Road</a><a href="/#tournament">The Pickleball</a><a href="/#comfort">The Experience</a><a href="/#hosts">Your Hosts</a>
  </div>
  <a class="pill red" href="/#book">Book Now</a>
</nav>"""


def page(path, title, desc, body, jsonld, fonts=""):
    url = SITE + path
    font_link = f'<link href="https://fonts.googleapis.com/css2?family={fonts}&display=swap" rel="stylesheet">\n' if fonts else ""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<link rel="icon" href="/assets/favicon-32.png" sizes="32x32">
<link rel="icon" href="/assets/favicon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/favicon-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pickle Dot Tours">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SHARE_IMG}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{SHARE_IMG}">
<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Passion+One:wght@700&family=Barlow+Condensed:wght@600;700&family=Atkinson+Hyperlegible+Next:ital,wght@0,400;0,700;1,400&family=Yesteryear&display=swap" rel="stylesheet">
{font_link}<style>{BASE_CSS}{EXTRA_CSS}</style>
{GTM_HEAD}
</head>
<body>
{GTM_BODY}
{nav()}
{body}
{FOOTER}
<script src="https://pickle.tours/attrib.js" defer></script>
</body>
</html>
"""


def crumbs(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + p} for i, (n, p) in enumerate(items)]}


def cta():
    return """<section class="cta-band">
  <div class="wrap">
    <h2>Eleven days, Chicago to the Pacific.</h2>
    <p>Ten pickleball sessions, historic hotels and the whole of Route 66. Every 2027 departure is on sale now.</p>
    <a class="btn" href="/#book">Book now</a>
    <a class="btn clay" href="/#info-session">Join a Tuesday info session</a>
  </div>
</section>"""


def city_page(c, i):
    path = f"/cities/{c['slug']}"
    fam = c["font"].replace(" ", "+")
    when = "".join(f"<div><dt>{e(d)}</dt><dd>{e(t)}</dd></div>" for d, t in c["when"])
    hotels = "".join(f"""<div class="card"><span class="where">Your hotel</span><h3>{e(n)}</h3>
      <p><b>{e(a)}</b></p><p>{e(w)}</p></div>""" for n, a, w in c["hotels"])
    sections = ""
    for head, picks in c["sections"]:
        items = "".join(f"""<div class="pick"><h3>{e(n)}</h3><span class="where">{e(w)}</span><p>{e(why)}</p></div>"""
                        for n, w, why in picks)
        sections += f'<div class="picks"><h2>{e(head)}</h2>{items}</div>\n'
    tips = "".join(f"<li>{e(t)}</li>" for t in c["tips"])
    slots = "".join(f'<div class="ph-slot" data-photo="{c["slug"]}-{k}">Photo to choose: {lbl}</div>'
                    for k, lbl in (("hotel", "the hotel"), ("neighborhood", "the neighborhood"), ("landmark", "a Route 66 landmark")))
    prev_c = D.CITIES[i - 1] if i > 0 else None
    next_c = D.CITIES[i + 1] if i + 1 < len(D.CITIES) else None
    pager = '<div class="pager">'
    pager += f'<a href="/cities/{prev_c["slug"]}">&larr; {e(prev_c["name"])}</a>' if prev_c else '<a href="/westbound">&larr; Westbound day by day</a>'
    pager += f'<a href="/cities/{next_c["slug"]}">{e(next_c["name"])} &rarr;</a>' if next_c else '<a href="/eastbound">Eastbound day by day &rarr;</a>'
    pager += "</div>"
    body = f"""<header class="sub-hero">
  <div class="wrap">
    <p class="crumbs"><a href="/">Route 66 Pickleball Tour</a> &rsaquo; City guides</p>
    <h1 style="font-family:'{c['font']}',cursive">{e(c['name'])}</h1>
    <span class="state">{e(c['state'])}</span>
    <p class="lede">{e(c['intro'])}</p>
  </div>
</header>
<section class="guide">
  <div class="wrap">
    <div class="stay">
      {hotels}
      <div class="card when"><span class="where">When we're here</span><dl>{when}</dl></div>
    </div>
    <p class="checked">Hotels named are those contracted for 2027. Where a property becomes unavailable we substitute one of comparable or superior standard &mdash; see <a href="https://pickle.tours/booking-terms">Terms</a>.</p>
    <div class="photos">{slots}</div>
{sections}
    <div class="tips"><h2>Good to know</h2><ul>{tips}</ul></div>
    <p class="checked">Picks checked {D.CHECKED}. Hours change, so call ahead or ask the front desk. Dinner and drinks are on you; breakfast and lunch are on the tour.</p>
    {pager}
  </div>
</section>
{cta()}"""
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), (c["name"], path)]),
          {"@context": "https://schema.org", "@type": "WebPage", "url": SITE + path, "name": c["title"],
           "about": {"@type": "City", "name": f"{c['name']}, {c['state']}"}, "publisher": ORG}]
    return path, page(path, c["title"], c["desc"], body, ld, fonts=fam)


def direction_page(key, days, other):
    nice = "Westbound" if key == "westbound" else "Eastbound"
    route = "Chicago to Santa Monica" if key == "westbound" else "Santa Monica to Chicago"
    path = f"/{key}"
    title = f"Route 66 Pickleball Tour Itinerary: {route}"
    desc = f"The 11-day {nice.lower()} Route 66 Pickleball Tour, {route}, day by day: where we sleep, where we play and the Route 66 landmarks along the way."
    items = ""
    for day, wd, slug, landmark, what, play, along in days:
        if slug:
            c = BY_SLUG[slug]
            city = f'<span class="city">{e(c["name"])}, {e(c["state"])}</span>'
            link = f'<a class="guide-link" href="/cities/{slug}">{e(c["name"])} guide: where to eat and what to do &rarr;</a>'
        else:
            city, link = '<span class="city">Fly home</span>', ""
        al = ("<ul>" + "".join(f"<li>{e(a)}</li>" for a in along) + "</ul>") if along else ""
        items += f"""<li class="day"><div><span class="marker">{e(day)}</span><span class="wd">{e(wd)}</span></div>
  <div>{city}<span class="landmark">{e(landmark)}</span><p>{e(what)}</p><span class="play">{e(play)}</span>{al}<p style="margin-top:.6rem">{link}</p></div></li>\n"""
    body = f"""<header class="sub-hero">
  <div class="wrap">
    <p class="crumbs"><a href="/">Route 66 Pickleball Tour</a> &rsaquo; {nice}</p>
    <h1>{nice}</h1>
    <span class="state">{route} &middot; 11 days, 10 nights</span>
    <p class="lede">The same tour as the {other} run, in the other direction: same resorts, same landmarks, ten morning sessions. Here's how the days fall.</p>
  </div>
</header>
<section class="guide">
  <div class="wrap">
    <ol class="days">
{items}    </ol>
    <p class="checked">Hotels named are those contracted for 2027. Where a property becomes unavailable we substitute one of comparable or superior standard &mdash; see <a href="https://pickle.tours/booking-terms">Terms</a>.</p>
    <p class="checked">Exact stops and times are in the route book every guest receives before departure. Landmarks along the way can change with road conditions.</p>
    <div class="pager"><a href="/">&larr; The tour</a><a href="/{other}">{other.capitalize()} day by day &rarr;</a></div>
  </div>
</section>
{cta()}"""
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), (nice, path)]),
          {"@context": "https://schema.org", "@type": "TouristTrip", "name": title, "url": SITE + path, "provider": ORG,
           "itinerary": {"@type": "ItemList", "itemListElement": [
               {"@type": "ListItem", "position": n + 1, "item": {"@type": "City", "name": f'{BY_SLUG[d[2]]["name"]}, {BY_SLUG[d[2]]["state"]}'}}
               for n, d in enumerate([x for x in days if x[2]])]}}]
    return path, page(path, title, desc, body, ld)


def itinerary_page():
    path = "/itinerary"
    title = "Route 66 Pickleball Tour Itinerary: 11 Days, Both Directions"
    desc = ("The Route 66 Pickleball Tour itinerary at a glance: 11 days and 10 nights between Chicago and Santa Monica, "
            "westbound or eastbound, with where we sleep, where we play and the landmarks between.")

    def column(key, days, route):
        nice = key.capitalize()
        rows = ""
        for day, wd, slug, landmark, what, play, along in days:
            city = f'{BY_SLUG[slug]["name"]}, {BY_SLUG[slug]["state"]}' if slug else "Fly home"
            rows += (f'<li><span class="marker">{e(day)}<br>{e(wd)}</span>'
                     f'<span><span class="city">{e(city)}</span><span class="note">{e(landmark)} &middot; {e(play)}</span></span></li>\n')
        return f"""<div class="card">
      <span class="where">{route}</span>
      <h2>{nice}</h2>
      <ol class="it-list">
{rows}      </ol>
      <a class="guide-link" style="font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:1.1rem;color:var(--blue)" href="/{key}">{nice} day by day &rarr;</a>
    </div>"""

    body = f"""<header class="sub-hero">
  <div class="wrap">
    <p class="crumbs"><a href="/">Route 66 Pickleball Tour</a> &rsaquo; Itinerary</p>
    <h1>The itinerary</h1>
    <span class="state">Chicago &harr; Santa Monica &middot; 11 days, 10 nights</span>
    <p class="lede">One tour, run in both directions. Westbound starts at the BEGIN sign in Chicago and ends on the pier in Santa Monica; eastbound runs the same road the other way. Pick the direction that suits your flights and your calendar.</p>
  </div>
</header>
<section class="guide">
  <div class="wrap" style="max-width:1200px">
    <div class="it-grid">
    {column("westbound", D.WESTBOUND, "Chicago to Santa Monica")}
    {column("eastbound", D.EASTBOUND, "Santa Monica to Chicago")}
    </div>
    <div class="tips rhythm"><h2>How a day runs</h2><ul>
      <li>Breakfast on your own schedule, on the hotel's credit, before the motorcoach leaves. It never leaves before 8:30 am.</li>
      <li>A morning session on six courts, most of them two hours, with a clinic from the local pro where the club has one.</li>
      <li>Lunch is on the tour every day: a box lunch at the courts or a seated lunch at a Route 66 landmark on the drive.</li>
      <li>Afternoons on the road, with a comfort stop at least every three hours and the landmarks in between.</li>
      <li>Evenings are yours, in neighborhoods chosen for their restaurants. The tour hosts the Kickoff Reception and the Farewell Happy Hour.</li>
    </ul></div>
    <p class="checked">Hotels named are those contracted for 2027. Where a property becomes unavailable we substitute one of comparable or superior standard &mdash; see <a href="https://pickle.tours/booking-terms">Terms</a>.</p>
    <p class="checked">Exact stops and times are in the route book every guest receives before departure. Landmarks along the way can change with road conditions.</p>
    <div class="pager"><a href="/westbound">&larr; Westbound day by day</a><a href="/eastbound">Eastbound day by day &rarr;</a></div>
  </div>
</section>
{cta()}"""
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), ("Itinerary", path)]),
          {"@context": "https://schema.org", "@type": "WebPage", "url": SITE + path, "name": title, "publisher": ORG}]
    return path, page(path, title, desc, body, ld)


def faq_page():
    path = "/faq"
    title = "Route 66 Pickleball Tour FAQ: levels, booking and travel"
    desc = "Answers to common questions about the Route 66 Pickleball Tour: skill level, partners, what's included, hotels, deposits, airports and luggage."
    groups, qa = "", []
    for g, items in D.FAQ:
        groups += f'<div class="faq-group"><h3>{e(g)}</h3>'
        for q, a in items:
            groups += f"<details><summary>{e(q)}</summary><p>{a}</p></details>"
            qa.append({"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", a)}})
        groups += "</div>\n"
    body = f"""<header class="sub-hero">
  <div class="wrap">
    <p class="crumbs"><a href="/">Route 66 Pickleball Tour</a> &rsaquo; FAQ</p>
    <h1>Before you ask.</h1>
    <p class="lede">Everything people ask us about the tour. Still wondering? Call or text 1-888-774-DINK, or bring your question to a Tuesday info session.</p>
  </div>
</header>
<section class="faq">
  <div class="wrap">
{groups}  </div>
</section>
{cta()}"""
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), ("FAQ", path)]),
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": qa}]
    return path, page(path, title, desc, body, ld)


def write(path, content):
    f = ROOT / (path.lstrip("/") + ".html")
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(content, encoding="utf-8")
    return path


def sitemap(paths):
    home = re.search(r"<url><loc>https://route66pickleballtour.com/</loc>.*?</url>",
                     (ROOT / "sitemap.xml").read_text(encoding="utf-8"), re.S).group(0)
    urls = "\n".join(f"  <url><loc>{SITE}{p}</loc><changefreq>monthly</changefreq><priority>{'0.8' if p in ('/itinerary', '/westbound', '/eastbound') else '0.7'}</priority></url>" for p in paths)
    (ROOT / "sitemap.xml").write_text(f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  {home}
{urls}
</urlset>
""", encoding="utf-8")


if __name__ == "__main__":
    built = [write(*itinerary_page()),
             write(*direction_page("westbound", D.WESTBOUND, "eastbound")),
             write(*direction_page("eastbound", D.EASTBOUND, "westbound")),
             write(*faq_page())]
    built += [write(*city_page(c, i)) for i, c in enumerate(D.CITIES)]
    sitemap(built)
    print("built", len(built), "pages:", ", ".join(built))
