#!/usr/bin/env python3
"""Build the city guides (/cities/<slug>), /itinerary (westbound + eastbound tabs) and /faq from tools/pages_data.py.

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
GUIDE_PHOTOS = json.loads((ROOT / "tools" / "guide_photos.json").read_text(encoding="utf-8"))

e = lambda s: html.escape(s, quote=True)

# City-guide hero photos: assets/cities/<slug>.webp, made by tools/build_city_heroes.py
CITY_HERO_ALT = {
    "chicago": "The Route 66 BEGIN sign on Adams Street with the Willis Tower behind it",
    "st-louis": "The Gateway Arch and downtown St. Louis lit up at night across the Mississippi",
    "grand-lake": "Pickleball courts at Shangri-La Resort on Grand Lake at sunset",
    "amarillo": "The spray-painted cars of Cadillac Ranch outside Amarillo",
    "albuquerque": "Hot-air balloons over Hotel Parq Central in Albuquerque",
    "flagstaff": "Looking up through towering ponderosa pines against a bright sky",
    "la-quinta": "The pool at La Quinta Resort & Club with the Santa Rosa Mountains behind",
    "santa-monica": "Santa Monica Pier and the Ferris wheel at sunset",
}

# Real photos replacing AI skylines (Mike, 5 Dec 2026); licence needs a credit wherever they appear
CITY_HERO_CREDIT = {
    "st-louis": ("Photo: Daniel Schwen / CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:St_Louis_night_expblend.jpg"),
}


def hero_credit(slug):
    cr = CITY_HERO_CREDIT.get(slug)
    return f'<figcaption><a href="{cr[1]}" rel="nofollow noopener" target="_blank">{e(cr[0])}</a></figcaption>' if cr else ""


EXTRA_CSS = """
  .cta-band .btn{margin:6px}
  .day-nudge{list-style:none}
  .otr-nudge{margin:0;padding:clamp(18px,2vw,30px) 0;text-align:center;font-weight:700}
  .otr-nudge a{color:var(--blue);text-underline-offset:4px}
.play-note{background:rgba(231,251,32,.35);border-left:6px solid currentColor;padding:1rem 1.3rem;margin:1.5rem 0;border-radius:6px}
.play-note h2{margin:0 0 .4rem}.play-note p{margin:0}
.city-faq{margin:2rem 0}.city-faq details{border-bottom:1px solid rgba(4,66,29,.25);padding:.8rem 0}
.city-faq summary{font-weight:700;cursor:pointer}.city-faq p{margin:.5rem 0 0}
.from-blog{border-top:3px solid currentColor;margin:2.5rem 0 1rem;padding-top:1.2rem}
.from-blog ul{padding-left:1.2rem;margin:.6rem 0}
.from-blog li{margin:.35rem 0;font-weight:700}
  .hero-photo figcaption,.day-pic figcaption{font-size:.72rem;line-height:1.3;opacity:.75;margin-top:.35rem}
  .hero-photo figcaption a,.day-pic figcaption a{color:inherit}
  /* On the Road block on built pages: the home page's 'country' spacing is sized for a full chapter break */
  .otr-band{padding-top:clamp(48px,6vw,96px)}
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
  .g-photo{margin:0}
  .g-photo img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:16px;border:3px solid var(--cream);box-shadow:0 8px 18px rgba(120,70,20,.22)}
  .g-photo figcaption{font-size:.72rem;line-height:1.3;opacity:.7;margin-top:.35rem}
  .g-photo figcaption a{color:inherit}
  .photos{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem;margin:1.6rem 0}
  .hotel-gallery h2{font-size:clamp(1.6rem,2.6vw,2.4rem);margin:1.6rem 0 0}
  .hotel-gallery .photos{margin-top:.8rem}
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
  /* One itinerary page, two tabs (Mike, 2 Dec 2026) */
  .dir-tabs{display:flex;gap:.8rem;flex-wrap:wrap;margin:0 0 1.6rem}
  .dir-tab{font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:clamp(1.05rem,1.3vw,1.35rem);
    border:2px solid var(--blue);background:transparent;color:var(--blue);border-radius:64px;padding:.45em 1.4em;cursor:pointer}
  .dir-tab small{display:block;font-weight:600;letter-spacing:.06em;font-size:.8em;opacity:.85;text-transform:none}
  .dir-tab[aria-selected="true"]{background:var(--blue);color:var(--cream)}
  .dir-panel h2{margin-bottom:.4rem}
  /* City guides: photo on the right of the blue hero, below it on phones (Mike, 2 Dec 2026) */
  .sub-hero > .wrap.with-photo{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(24px,4vw,64px);align-items:center}
  .hero-photo{margin:0}
  .hosts-photo{max-width:380px;justify-self:center;width:100%}
  .hero-photo img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:28px;border:4px solid var(--cream);box-shadow:0 10px 24px rgba(0,0,0,.3)}
  .hero-photo.hosts-photo img{aspect-ratio:1/1;border-radius:50%;border:6px solid var(--optic);box-shadow:0 18px 40px rgba(0,0,0,.18)}
  @media(max-width:900px){.sub-hero > .wrap.with-photo{grid-template-columns:1fr}.hero-photo img{border-radius:20px}}
  @media(max-width:760px){.stay{grid-template-columns:1fr}.sub-hero{padding:8px 12px}.sub-hero > .wrap{border-radius:28px}}
  /* Itinerary photos: one per day card plus a header collage (Mike, 5 Dec 2026) */
  .day.has-pic{grid-template-columns:9rem minmax(0,1fr) clamp(200px,24vw,320px)}
  .day-pic{margin:0;align-self:start}
  .day-pic img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:12px;border:3px solid var(--cream);box-shadow:0 6px 14px rgba(0,0,0,.22)}
  .day-pic.cutout img{object-fit:contain;border:0;box-shadow:none;border-radius:0}
  .hero-collage{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .hero-collage img{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:18px;border:3px solid var(--cream);box-shadow:0 8px 18px rgba(0,0,0,.3)}
  @media(max-width:900px){.day.has-pic{grid-template-columns:9rem minmax(0,1fr)}.day-pic{grid-column:2;max-width:440px}}
  @media(max-width:620px){.day,.day.has-pic{grid-template-columns:1fr;gap:.6rem}.day-pic{grid-column:auto}}
  /* /info-session (Mike, 2 Dec 2026) */
  .past{padding:clamp(40px,4vw,72px) 0}
  .past .wrap{max-width:960px}
  .past h2{font-size:clamp(2rem,3.4vw,3.4rem)}
  .rec-list{list-style:none;padding:0;margin:1.4rem 0 0;display:grid;gap:.8rem}
  .rec-list li{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;padding:1rem 1.3rem;border:2px solid var(--tan);border-radius:20px}
  .rec-list .when{font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:1.15rem}
  .rec-list .len{display:block;font-size:.95rem;opacity:.75}
  /* /groups: organize a group + block quotes (Mike, 12 Dec 2026) */
  .gsteps{counter-reset:s;list-style:none;padding:0;margin:1.2rem 0;display:grid;gap:1rem}
  .gsteps li{counter-increment:s;position:relative;padding:1.2rem 1.4rem 1.2rem 4.6rem;background:url(/assets/kimp/paper-plain.webp) center/cover;border-radius:16px;box-shadow:0 8px 18px rgba(120,70,20,.22)}
  .gsteps li::before{content:counter(s);position:absolute;left:1.2rem;top:1rem;width:2.4rem;height:2.4rem;border-radius:50%;background:var(--red);color:var(--cream);
    font-family:'Passion One','Arial Black',sans-serif;font-size:1.5rem;display:flex;align-items:center;justify-content:center}
  .gsteps strong{color:var(--blue)}
  .gnote{font-size:.95rem;opacity:.85}
  .guide .wrap.glayout{max-width:1280px;display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:clamp(28px,3.5vw,56px);align-items:start}
  .gblock{position:sticky;top:24px;background:url(/assets/kimp/paper-plain.webp) center/cover;border:3px solid var(--blue);border-radius:24px;padding:22px 22px 16px;box-shadow:0 10px 24px rgba(120,70,20,.25)}
  .gblock h2{font-size:clamp(1.5rem,1.9vw,1.9rem);margin:0 0 .4rem}
  .gblock .gblock-lede{font-weight:700;color:var(--blue);margin:0 0 1rem}
  .gblock .gform .field{margin-bottom:.7rem}
  .gblock .gnote{font-size:.85rem;margin:.8rem 0 0}
  .gblock .rooms{border:0;padding:0;margin:0 0 .7rem;min-width:0}
  .gblock .rooms legend{font-weight:700;padding:0;margin-bottom:.35rem}
  .gblock .rgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .gblock .rgrid .field{margin:0}
  .gblock .rgrid label{font-size:.8rem;line-height:1.2;min-height:3.6em;display:flex;align-items:flex-end}
  .gblock .rtotal{font-size:.85rem;margin:.4rem 0 0}
  @media(max-width:960px){.guide .wrap.glayout{grid-template-columns:1fr}.gblock{position:static}}
  .booked{background:var(--optic);color:var(--green);border-radius:24px;padding:1.4rem 1.6rem;margin:2rem 0}
  .booked h2{color:var(--green);font-size:clamp(1.8rem,3vw,2.8rem);margin:0 0 .3rem}
  .gform-card{background:url(/assets/kimp/paper-plain.webp) center/cover;border-radius:24px;padding:clamp(22px,3vw,40px);box-shadow:0 10px 24px rgba(120,70,20,.25);margin:1.6rem 0 2.4rem}
  .gform-card h2{font-size:clamp(1.8rem,3vw,2.8rem);margin-top:0}
  .gform .grid{display:grid;grid-template-columns:1fr 1fr;gap:0 1rem}
  .gform .field{margin-bottom:1rem}
  .gform label,.gform legend{display:block;font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--blue);font-size:1.05rem;margin-bottom:.3rem}
  .hero-photo.groups-photo img{height:auto;aspect-ratio:3/2;object-position:50% 45%}
  .sub-hero .groups-cta{margin-top:1.6rem}
  .sub-hero h1.groups-h1{font-size:clamp(2.2rem,3.6vw,4rem)}
  .gform .req{color:var(--red)}
  .gform .req-note{font-size:.95rem;margin:0 0 1rem}
  .gform .opt{text-transform:none;letter-spacing:0;font-weight:600;color:var(--ink);opacity:.7}
  .gform input:not([type=checkbox]),.gform select,.gform textarea{width:100%;font:inherit;font-size:1rem;padding:12px 14px;border:2px solid rgba(150,100,50,.35);border-radius:12px;background:#FFF6E3;color:var(--ink)}
  .gform fieldset{border:2px dashed rgba(150,100,50,.45);border-radius:16px;padding:1rem 1.2rem;margin:0 0 1rem}
  .gform .depcols{display:grid;grid-template-columns:1fr 1fr;gap:.4rem 1.6rem}
  .gform .depcols h3{font-size:1.3rem;margin:.4rem 0 .4rem}
  .gform .depcols h3 span{display:block;font-family:'Atkinson Hyperlegible Next',system-ui,sans-serif;font-weight:400;font-size:.85rem;color:var(--ink)}
  .gform .depcols label,.gform label.check{display:flex;gap:.6rem;align-items:center;font-family:'Atkinson Hyperlegible Next',system-ui,sans-serif;font-weight:400;text-transform:none;letter-spacing:0;color:var(--ink);font-size:1rem;margin:.35rem 0}
  .gform label.check{margin:0 0 1rem}
  .gform input[type=checkbox]{width:1.2rem;height:1.2rem;accent-color:var(--blue);flex:none}
  .gform .hp{position:absolute;left:-9999px}
  .gform .cf-turnstile{margin:.4rem 0 1rem}
  .gform button{width:100%;background:var(--blue);color:#fff;border-radius:40px;padding:16px;border:0;cursor:pointer;
    font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:clamp(1.05rem,1.25vw,1.4rem)}
  .gform button:disabled{opacity:.6}
  .gform [role=status]{margin:.8rem 0 0;font-weight:700;color:var(--green)}
  @media(max-width:640px){.gform .grid,.gform .depcols{grid-template-columns:1fr}}
"""


def nav():
    return """<nav class="topnav" aria-label="Main">
  <a class="brand" href="/" aria-label="Route 66 Pickleball Tour home"><img src="/assets/route66-pickleball-tour-logo.png" alt="" width="76" height="80"></a>
  <div class="menu">
    <a href="/#route">The Road</a><a href="/#tournament">The Pickleball</a><a href="/#comfort">The Experience</a><a href="/#hosts">Your Hosts</a>
  </div>
  <div class="nav-social"><a href="https://www.facebook.com/pickle.tours/" target="_blank" rel="noopener" aria-label="Pickle Dot Tours on Facebook" data-social="facebook" data-social-at="header"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg></a> <a href="https://www.instagram.com/pickle.dot.tours/" target="_blank" rel="noopener" aria-label="Pickle Dot Tours on Instagram" data-social="instagram" data-social-at="header"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2.2c3.2 0 3.58 0 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s0 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.65.07-4.85.07s-3.58 0-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s0-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zm0 4.86a4.94 4.94 0 1 0 0 9.88 4.94 4.94 0 0 0 0-9.88zm0 8.15a3.21 3.21 0 1 1 0-6.42 3.21 3.21 0 0 1 0 6.42zm5.14-9.5a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3z"/></svg></a> <a href="https://www.youtube.com/@pickle-dot-tours" target="_blank" rel="noopener" aria-label="Pickle Dot Tours on YouTube" data-social="youtube" data-social-at="header"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z"/></svg></a></div>
  <div class="nav-ctas"><a class="pill blue rally" href="/groups" data-cta="nav-rally">Rally your friends</a><a class="pill red" href="/#book">Book Now</a></div>
</nav>"""


WIDGET_JS = '<script src="https://pickle.tours/webinars/widget.js" defer></script>'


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
{CLUB_JS}
{WIDGET_JS if ('data-pdt-webinar' in body and 'webinars/widget.js' not in body) else ""}
<script src="https://pickle.tours/attrib.js" defer></script>
<script src="/assets/launch-offer.js" defer></script>
<script src="/assets/sticky-nav.js" defer></script>
<script src="/assets/cta-clicks.js" defer></script>
<script src="/assets/availability-popup.js" defer></script>
</body>
</html>
"""


def crumbs(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + p} for i, (n, p) in enumerate(items)]}


# On the Road + Tuesday info-session sign-ups on every built page (Mike, 3 Dec 2026). Both blocks are lifted
# from index.html at build time so their copy always matches the home page; edit them there, then rebuild.
_OTR = re.search(r'<div class="wrap otr-split" id="on-the-road">.*?</form>\s*</div>\s*<p class="otr-follow">.*?</p>\s*</div>\s*</div>', INDEX, re.S).group(0)
OTR_SECTION = '<section class="country otr-band">\n  ' + _OTR + '\n</section>'
LIVE_SECTION = re.search(r'<section class="live" id="info-session">.*?</section>', INDEX, re.S).group(0)
CLUB_JS = """<script>
  /* Credit an On the Road signup to the club whose short link brought the visitor (code kept by the home page). */
  (function(){try{var c=sessionStorage.getItem('club_code')||'';if(!c)return;
    document.querySelectorAll('form[name=on-the-road] input[name=club]').forEach(function(i){i.value=c})}catch(e){}})();
</script>"""


def signups(webinar=True, zoom_first=False):
    if zoom_first:  # FAQ readers have questions (Mike, 24 Dec 2026)
        return LIVE_SECTION + "\n" + OTR_SECTION + "\n"
    return OTR_SECTION + "\n" + (LIVE_SECTION + "\n" if webinar else "")


def otr_line(name):
    """One line partway down the page, to the On the Road form (Mike, 24 Dec 2026)."""
    return f'<p class="otr-nudge"><a href="#on-the-road" data-cta="{name}">Get this day by day in your inbox</a></p>'


def cta(name):
    return """<section class="cta-band">
  <div class="wrap">
    <h2>Eleven days, Chicago to the Pacific.</h2>
    <p>Ten pickleball sessions with just 5.3 players per court, historic hotels and the whole of Route 66. Every 2027 departure is on sale now.</p>
    <a class="btn" href="/#book" data-cta="NAME-book">Book now</a>
    <a class="btn mc-alt" href="/availability" data-avail-open data-cta="NAME-email">Email me prices and dates</a>
  </div>
</section>""".replace("NAME", name)


def city_page(c, i):
    path = f"/cities/{c['slug']}"
    seo = D.SEO.get(c["slug"], {})
    c = dict(c, title=seo.get("title", c["title"]), desc=seo.get("desc", c["desc"]), intro=seo.get("intro", c["intro"]))
    secs, r66 = [], list(seo.get("route66", []))
    for head, picks in c["sections"]:
        if head == seo.get("route66_from"):
            r66 += picks
            continue
        if head == seo.get("drop_section"):
            continue
        picks = [p for p in picks if p[0] not in seo.get("drop", [])]
        if picks:
            secs.append((head, picks))
    if r66:
        secs.insert(0, (seo.get("route66_head", "Route 66 here"), r66))
    c["sections"] = secs
    fam = c["font"].replace(" ", "+")
    when = "".join(f"<div><dt>{e(d)}</dt><dd>{e(t)}</dd></div>" for d, t in c["when"])
    hotels = "".join(f"""<div class="card"><span class="where">Your hotel</span><h3>{e(n)}</h3>
      <p><b>{e(a)}</b></p><p>{e(w)}</p></div>""" for n, a, w in c["hotels"])
    sections = ""
    for head, picks in c["sections"]:
        items = "".join(f"""<div class="pick"><h3>{e(n)}</h3><span class="where">{e(w)}</span><p>{e(why)}</p></div>"""
                        for n, w, why in picks)
        sections += f'<div class="picks"><h2>{e(head)}</h2>{items}</div>\n'
    if any(n.endswith("*") for _, picks in c["sections"] for n, _, _ in picks):
        sections += '<p class="footnote">*Golf and spa are not included.</p>\n'
    tips = "".join(f"<li>{e(t)}</li>" for t in c["tips"])
    keys = (D.BLOG_LINKS.get(c["slug"], []) + D.BLOG_GENERAL)[:2]
    blog = "".join(f'<li><a href="{e(D.BLOG_POSTS[k][1])}?utm_source=route66pickleballtour.com&amp;utm_medium=city_guide&amp;utm_campaign=blog_link" '
                   f'data-ad="blog-{c["slug"]}">{e(D.BLOG_POSTS[k][0])}</a></li>' for k in keys)
    play = f'<div class="play-note"><h2>Pickleball on this stop</h2><p>{e(seo["pickleball"])}</p></div>' if seo.get("pickleball") else ""
    faqs = seo.get("faq", [])
    faq_html = ("<div class=\"city-faq\"><h2>Questions</h2>" + "".join(
        f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in faqs) + "</div>") if faqs else ""
    blog = f'<div class="from-blog"><h2>From the blog</h2><ul>{blog}</ul><p><a href="https://pickle.tours/blog/">More Postcards from the Kitchen</a></p></div>' if blog else ""
    slots = ""
    for k in ("hotel", "neighborhood", "landmark"):  # Photo boxes filled 5 Dec 2026 (Mike); data in tools/guide_photos.json
        ph = GUIDE_PHOTOS.get(f"{c['slug']}-{k}")
        if not ph:
            continue
        credit = e(ph["credit"])
        if ph.get("link"):
            credit = f'<a href="{e(ph["link"])}" rel="nofollow noopener" target="_blank">{credit}</a>'
        slots += (f'<figure class="g-photo"><img src="/assets/cities/guide/{c["slug"]}-{k}.webp" alt="{e(ph["alt"])}" '
                  f'width="1200" height="900" loading="lazy" decoding="async"><figcaption>{credit}</figcaption></figure>')
    # More hotel photos, sent by each hotel (Dec 2026); keys {slug}-hotel-2, -hotel-3 ... in tools/guide_photos.json
    more = ""
    n = 2
    while (ph := GUIDE_PHOTOS.get(f"{c['slug']}-hotel-{n}")):
        more += (f'<figure class="g-photo"><img src="/assets/cities/guide/{c["slug"]}-hotel-{n}.webp" alt="{e(ph["alt"])}" '
                 f'width="1200" height="900" loading="lazy" decoding="async"><figcaption>{e(ph["credit"])}</figcaption></figure>')
        n += 1
    credits = {GUIDE_PHOTOS[f"{c['slug']}-hotel-{k}"]["credit"] for k in range(2, n)}
    gallery = (f'<div class="hotel-gallery"><h2>Inside your hotel{"s" if len(credits) > 1 else ""}</h2>'
               f'<div class="photos">{more}</div></div>') if more else ""
    prev_c = D.CITIES[i - 1] if i > 0 else None
    next_c = D.CITIES[i + 1] if i + 1 < len(D.CITIES) else None
    pager = '<div class="pager">'
    pager += f'<a href="/cities/{prev_c["slug"]}">&larr; {e(prev_c["name"])}</a>' if prev_c else '<a href="/itinerary#westbound">&larr; Westbound day by day</a>'
    pager += f'<a href="/cities/{next_c["slug"]}">{e(next_c["name"])} &rarr;</a>' if next_c else '<a href="/itinerary#eastbound">Eastbound day by day &rarr;</a>'
    pager += "</div>"
    body = f"""<header class="sub-hero">
  <div class="wrap with-photo">
    <div class="hero-text">
    <p class="crumbs"><a href="/">Route 66 Pickleball Tour</a> &rsaquo; City guides</p>
    <h1 style="font-family:'{c['font']}',cursive">{e(c['name'])}</h1>
    <span class="state">{e(c['state'])}</span>
    <p class="lede">{e(c['intro'])}</p>
    </div>
    <figure class="hero-photo"><img src="/assets/cities/{c['slug']}.webp" alt="{e(CITY_HERO_ALT[c['slug']])}" width="1200" height="900" fetchpriority="high">{hero_credit(c['slug'])}</figure>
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
    {gallery}
    {play}
{otr_line("city-otr-line")}{sections}
    <div class="tips"><h2>Good to know</h2><ul>{tips}</ul></div>
    {faq_html}
    {blog}
    <p class="checked">Picks checked {D.CHECKED}. Hours change, so call ahead or ask the front desk. Dinner and drinks are on you; breakfast and lunch are on the tour.</p>
    {pager}
  </div>
</section>
{signups()}{cta("city")}"""
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), (c["name"], path)]),
          {"@context": "https://schema.org", "@type": "WebPage", "url": SITE + path, "name": c["title"],
           "about": {"@type": "City", "name": f"{c['name']}, {c['state']}"}, "publisher": ORG}]
    if faqs:
        ld.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]})
    return path, page(path, c["title"], c["desc"], body, ld, fonts=fam)


HOME_PIC = {  # Day 11 (fly home) has no city guide, so it gets its own picture
    "westbound": ("/assets/kimp/pier-sunset.webp", "Painting of Santa Monica Pier and the Pacific at sunset", 1100, 825, True),
    "eastbound": ("/assets/kimp/chicago-park.webp", "Painting of Chicago's lakefront park and Lake Michigan", 1100, 825, False),
}


def day_items(days, direction):
    items = ""
    for day, wd, slug, landmark, what, play, along in days:
        if day == "Day 6":
            items += '<li class="day-nudge">' + otr_line("itinerary-otr-line").strip() + "</li>\n"
        cap = hero_credit(slug) if slug else ""
        if slug:
            src, alt, w, h, cut = f"/assets/cities/{slug}.webp", CITY_HERO_ALT[slug], 1200, 900, False
        else:
            src, alt, w, h, cut = HOME_PIC[direction]
        pic = (f'<figure class="day-pic{" cutout" if cut else ""}"><img src="{src}" alt="{e(alt)}" '
               f'width="{w}" height="{h}" loading="lazy" decoding="async">{cap}</figure>')
        if slug:
            c = BY_SLUG[slug]
            city = f'<span class="city">{e(c["name"])}, {e(c["state"])}</span>'
            link = f'<a class="guide-link" href="/cities/{slug}">{e(c["name"])} guide: where to eat and what to do &rarr;</a>'
        else:
            city, link = '<span class="city">Fly home</span>', ""
        al = ("<ul>" + "".join(f"<li>{e(a)}</li>" for a in along) + "</ul>") if along else ""
        items += f"""<li class="day has-pic"><div><span class="marker">{e(day)}</span><span class="wd">{e(wd)}</span></div>
  <div>{city}<span class="landmark">{e(landmark)}</span><p>{e(what)}</p><span class="play">{e(play)}</span>{al}<p style="margin-top:.6rem">{link}</p></div>{pic}</li>\n"""
    return items


def itinerary_page():
    """One page, two tabs. /westbound and /eastbound redirect here (netlify.toml)."""
    path = "/itinerary"
    title = "Route 66 Pickleball Tour Itinerary: Chicago to Santa Monica, or back"
    desc = ("The 11-day Route 66 Pickleball Tour day by day, westbound or eastbound: "
            "where we sleep, where we play and the Route 66 landmarks along the way.")
    dirs = [("westbound", "Westbound", "Chicago to Santa Monica", "Starts on Sundays", D.WESTBOUND),
            ("eastbound", "Eastbound", "Santa Monica to Chicago", "Starts on Tuesdays", D.EASTBOUND)]
    tabs = "".join(
        f'<button class="dir-tab" role="tab" id="tab-{k}" aria-controls="{k}" aria-selected="{"true" if i == 0 else "false"}" '
        f'data-dir="{k}">{n}<small>{r}</small></button>' for i, (k, n, r, _, _d) in enumerate(dirs))
    panels = "".join(f"""<div class="dir-panel" role="tabpanel" id="{k}" aria-labelledby="tab-{k}">
      <h2>{n}: {r}</h2>
      <span class="state" style="color:var(--blue)">{w} &middot; 11 days, 10 nights</span>
      <ol class="days">
{day_items(d, k)}      </ol>
    </div>
""" for k, n, r, w, d in dirs)
    hi = ' fetchpriority="high"'
    collage = '<figure class="hero-collage">' + "".join(
        f'<img src="/assets/cities/{s_}.webp" alt="{e(CITY_HERO_ALT[s_])}" width="1200" height="900"{hi if i == 0 else ""}>'
        for i, s_ in enumerate(("chicago", "amarillo", "la-quinta", "santa-monica"))) + "</figure>"
    body = f"""<header class="sub-hero">
  <div class="wrap with-photo"><div>
    <p class="crumbs"><a href="/">Route 66 Pickleball Tour</a> &rsaquo; Itinerary</p>
    <h1>The itinerary</h1>
    <span class="state">11 days, 10 nights &middot; Chicago to Santa Monica, or back</span>
    <p class="lede">One tour, run both ways: same resorts, same landmarks, ten morning pickleball sessions with just 5.3 players per court. Pick your direction to see how the days fall.</p>
  </div>
  {collage}
  </div>
</header>
<section class="guide">
  <div class="wrap">
    <div class="dir-tabs" role="tablist" aria-label="Direction">{tabs}</div>
{panels}    <p class="checked">Hotels named are those contracted for 2027. Where a property becomes unavailable we substitute one of comparable or superior standard &mdash; see <a href="https://pickle.tours/booking-terms">Terms</a>.</p>
    <p class="checked">Exact stops and times are in the route book every guest receives before departure. Landmarks along the way can change with road conditions.</p>
    <div class="pager"><a href="/">&larr; The tour</a><a href="/faq">Questions? The FAQ &rarr;</a></div>
  </div>
</section>
<script>
(function(){{
  var tabs=[].slice.call(document.querySelectorAll('.dir-tab'));
  function show(k,push){{
    tabs.forEach(function(t){{
      var on=t.getAttribute('data-dir')===k;
      t.setAttribute('aria-selected',on?'true':'false');
      document.getElementById(t.getAttribute('aria-controls')).hidden=!on;
    }});
    if(push&&history.replaceState) history.replaceState(null,'','#'+k);
  }}
  tabs.forEach(function(t){{ t.addEventListener('click',function(){{ show(t.getAttribute('data-dir'),true); }}); }});
  function fromHash(){{ show(location.hash==='#eastbound'?'eastbound':'westbound',false); }}
  window.addEventListener('hashchange',fromHash);
  fromHash();
}})();
</script>
{signups()}{cta("itinerary")}"""
    def trip(n, r, d):
        return {"@context": "https://schema.org", "@type": "TouristTrip", "name": f"Route 66 Pickleball Tour, {n.lower()}: {r}",
                "url": SITE + path + "#" + n.lower(), "provider": ORG,
                "itinerary": {"@type": "ItemList", "itemListElement": [
                    {"@type": "ListItem", "position": i + 1, "item": {"@type": "City", "name": f'{BY_SLUG[x[2]]["name"]}, {BY_SLUG[x[2]]["state"]}'}}
                    for i, x in enumerate([y for y in d if y[2]])]}}
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), ("Itinerary", path)])] + [trip(n, r, d) for _, n, r, _, d in dirs]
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
{signups(zoom_first=True)}{cta("faq")}"""
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), ("FAQ", path)]),
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": qa}]
    return path, page(path, title, desc, body, ld)


def info_session_page():
    path = "/info-session"
    title = "Free Route 66 Pickleball Tour info session | Every Tuesday on Zoom"
    desc = "Join a free 45-minute info session on Zoom with your tour directors, or watch a past session. We walk the route day by day and answer your questions."
    body = """<header class="sub-hero">
  <div class="wrap with-photo"><div>
    <p class="crumbs"><a href="/">Route 66 Pickleball Tour</a> &rsaquo; Info session</p>
    <span class="label">Every Tuesday, live</span>
    <h1>Ask us anything.</h1>
    <p class="lede">Join us for a free 45-minute info session on Zoom. We walk the route day by day, cover what's included, pricing and how to reserve, and answer every question you bring. Bring a friend.</p>
  </div>
  <figure class="hero-photo hosts-photo"><img src="/assets/hosts-mike-trina-circle.webp" alt="Trina and Mike Nichols, founders of Pickle Dot Tours and your info session hosts" width="800" height="800" fetchpriority="high"></figure>
  </div>
</header>
<section class="live" id="register">
  <div class="wrap">
    <div>
      <span class="script">Save your seat</span>
      <h2>Pick a Tuesday.</h2>
      <p>Choose a date and register. Zoom emails you the link to join.</p>
    </div>
    <div class="widget-slot" data-pdt-webinar="info-session" data-pdt-open>
      <noscript><p><a class="btn" href="https://us06web.zoom.us/meeting/register/nJAW2r6mQCalLkIpCCsKOA">Register on Zoom</a></p></noscript>
    </div>
  </div>
</section>
<section class="past" id="watch">
  <div class="wrap">
    <span class="script">Can't make a Tuesday?</span>
    <h2>Watch a past session.</h2>
    <div id="rec-slot"><p>Recordings of past sessions are posted here. The first one goes up after our next session, so in the meantime, register above and we'll see you Tuesday.</p></div>
  </div>
</section>
<script>
(function(){
  var slot=document.getElementById('rec-slot');
  fetch('/api/webinar?kind=info-session&past=1').then(function(r){return r.json()}).then(function(j){
    if(!j.ok||!j.recordings||!j.recordings.length) return;
    var f=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'long',month:'long',day:'numeric',year:'numeric'});
    var ul=document.createElement('ul'); ul.className='rec-list';
    j.recordings.forEach(function(x){
      var li=document.createElement('li'), d=document.createElement('div'), w=document.createElement('span'), a=document.createElement('a');
      w.className='when'; w.textContent=f.format(new Date(x.start)); d.appendChild(w);
      if(x.minutes){var l=document.createElement('span'); l.className='len'; l.textContent=x.minutes+' minutes'; d.appendChild(l);}
      a.className='btn'; a.href=x.url; a.target='_blank'; a.rel='noopener'; a.textContent='Watch';
      li.appendChild(d); li.appendChild(a); ul.appendChild(li);
    });
    slot.innerHTML=''; slot.appendChild(ul);
  }).catch(function(){});
})();
</script>
<script src="https://pickle.tours/webinars/widget.js" defer></script>
""" + signups(webinar=False) + cta("info-session")
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), ("Info session", path)])]
    return path, page(path, title, desc, body, ld)


# 2027 departures for the group forms: dates only, never prices (Tour Amigo is the price source; Mike, 10 Dec 2026)
# Departure numbers (Mike, 15 Dec 2026): R66 + 27 + a two-digit sequence by date. Westbound is odd, eastbound even;
# R662701 is the first westbound. The same numbers are the WeTravel trip IDs.
DEPARTURES = [
    ("R662701", "Mar 14", "Mar 24"), ("R662702", "Mar 23", "Apr 2"), ("R662703", "Apr 12", "Apr 22"), ("R662704", "Apr 21", "May 1"),
    ("R662705", "May 9", "May 19"), ("R662706", "May 18", "May 28"), ("R662707", "Jun 6", "Jun 16"), ("R662708", "Jun 15", "Jun 25"),
    ("R662709", "Jul 11", "Jul 21"), ("R662710", "Jul 20", "Jul 30"), ("R662711", "Aug 8", "Aug 18"), ("R662712", "Aug 17", "Aug 27"),
    ("R662713", "Sep 12", "Sep 22"), ("R662714", "Sep 21", "Oct 1"), ("R662715", "Oct 3", "Oct 13"), ("R662716", "Oct 12", "Oct 22"),
]


def is_west(code):
    """Westbound departures have odd numbers, eastbound even."""
    return int(code[-2:]) % 2 == 1

GROUPS_JS = """<script>
/* Test copies (not the live domain) use Cloudflare's always-pass test key, since the live key works only on the live domain. */
if(!/(^|\\.)route66pickleballtour\\.com$/.test(location.hostname)){Array.prototype.forEach.call(document.querySelectorAll(".cf-turnstile"),function(e){e.setAttribute("data-sitekey","1x00000000000000000000AA");});}
/* The block form goes to /api/contact (Turnstile-checked, emailed to hello@pickle.tours, which feeds the Customer Support
   board), with the details written into one note. The organizer form goes to /api/rally/start (rally page + kit email). */
(function(){
  function v(f,n){var e=f.elements[n];return e?String(e.value||"").trim():"";}
  function depLabel(f){var s=f.elements["departure"];return s&&s.selectedIndex>0?s.options[s.selectedIndex].text:"";}
  function n(f,k){var x=parseInt(v(f,k),10);return isNaN(x)||x<0?0:x;}
  function rooms(f){var a=n(f,"rooms_two"),b=n(f,"rooms_one"),c=n(f,"rooms_companion");return {t:a,o:b,c:c,guests:2*a+b+2*c};}
  document.querySelectorAll("form.gform[data-kind=block]").forEach(function(f){
    var out=f.querySelector(".rtotal"),base=out.textContent;
    f.addEventListener("input",function(){var r=rooms(f);
      out.textContent=r.t+r.o+r.c?("That's "+r.guests+" guest"+(r.guests===1?"":"s")+(r.guests<8?". Blocks start at 8.":".")):base;});
    f.addEventListener("reset",function(){out.textContent=base;});
  });
  window.pdtGroupCheckFailed=function(){document.querySelectorAll("form.gform [role=status]").forEach(function(m){
    m.textContent="The quick check didn't load. Please email hello@pickle.tours or call 1-888-774-DINK instead.";});};
  document.querySelectorAll("form.gform").forEach(function(f){
    var msg=f.querySelector("[role=status]"),btn=f.querySelector("button");
    f.addEventListener("submit",function(e){
      e.preventDefault(); msg.textContent="";
      if(!f.checkValidity()){f.reportValidity();if(f.getAttribute("data-kind")==="block")msg.textContent="Please fill in the fields marked as needed.";return;}
      var kind=f.getAttribute("data-kind"),lines;
      if(kind==="block"){
        var r=rooms(f);
        if(r.guests<12){msg.textContent="Blocks start at 12 guests. Please add rooms so the total is 12 or more.";return;}
        lines=["BLOCK OF SEATS ENQUIRY","","Phone: "+v(f,"phone"),"Rooms for two players: "+r.t,"Rooms for one player: "+r.o,
          "Rooms for one player plus companion: "+r.c,"Total guests: "+r.guests,
          "Departure: "+depLabel(f),"Notes: "+(v(f,"notes")||"none")];
      }
      var fd;
      if(kind==="block"){
        fd=new FormData();
        fd.append("name",v(f,"name")); fd.append("email",v(f,"email")); fd.append("message",lines.join("\\n"));
        fd.append("bot-field",v(f,"bot-field")); fd.append("page",location.pathname+"#block");
        var ts=f.querySelector("[name=cf-turnstile-response]"); fd.append("cf-turnstile-response",ts?ts.value:"");
      } else {
        /* Organizers go to /api/rally/start, which makes their rally page at once and emails the kit. */
        fd=new FormData(f);
      }
      if(!fd.get("cf-turnstile-response")){msg.textContent="One moment, please finish the quick check above the button.";return;}
      btn.disabled=true; msg.textContent="Sending\\u2026";
      fetch(f.action,{method:"POST",body:fd,headers:{Accept:"application/json"}})
        .then(function(r){return r.json().catch(function(){return {ok:false};});})
        .then(function(d){
          if(d.ok){f.reset();
            if(kind==="block"){msg.textContent="Thanks, your note is in. We'll be in touch by email.";}
            else if(d.url&&/^https:\\/\\/[^\\/]+\\/rally\\/[a-z0-9-]+$/.test(d.url)){
              msg.textContent="Your rally page is ready: ";var a=document.createElement("a");a.href=d.url;a.target="_blank";a.rel="noopener";
              a.textContent=d.url.replace("https://","");msg.appendChild(a);
              msg.appendChild(document.createTextNode(". Your kit is in your email: share links, your flyer and a ready-made post."));}
            else if(d.existing){msg.textContent="You already have a rally page. We've emailed you its link and your kit again.";}
            else{msg.textContent="Thanks, you're in. Your rally kit is on its way to your email.";}
            try{(window.dataLayer=window.dataLayer||[]).push({event:"generate_lead",lead_source:kind==="block"?"group_block":"group_leader"});}catch(_){}}
          else{msg.textContent=d.error||"That didn't go through. Please email hello@pickle.tours instead.";}
          if(window.turnstile)try{turnstile.reset(f.querySelector(".cf-turnstile"));}catch(_){}
        })
        .catch(function(){msg.textContent="That didn't go through. Please email hello@pickle.tours instead.";})
        .finally(function(){btn.disabled=false;});
    });
  });
})();
</script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>"""

TURNSTILE = '<div class="cf-turnstile" data-sitekey="0x4AAAAAAGbYUhyRvoy0v589" data-size="flexible" data-error-callback="pdtGroupCheckFailed"></div>'


def groups_page():
    path = "/groups"
    title = "Rally a group on the Route 66 Pickleball Tour"
    desc = "Rally your friends, club or community for the Route 66 Pickleball Tour. Find out if your friends are in, with no risk. Fill in one short form to get your own rally page, share posts and a printable flyer. Your group gets a discount that grows with every booking."
    dir_name = lambda c: "Westbound" if is_west(c) else "Eastbound"
    opts = "".join(f'<option value="{c}">{dir_name(c)}: {a} to {b}, 2027</option>' for c, a, b in DEPARTURES)
    body = f"""<header class="sub-hero">
  <div class="wrap with-photo">
    <div>
    <p class="crumbs"><a href="/">Route 66 Pickleball Tour</a> &rsaquo; Groups</p>
    <span class="label">Bring your people</span>
    <h1 class="groups-h1">Rally your friends on Route 66, and save together.</h1>
    <p class="lede">Find out if your friends are in, with no risk to anyone. Fill in one short form and get your own rally page, ready-made posts for your socials and a printable flyer, right away.</p>
    <p class="groups-cta"><a class="btn optic" href="#start">Get my rally kit</a></p>
    </div>
    <figure class="hero-photo groups-photo"><img src="/assets/img/coach-boarding-800.webp" srcset="/assets/img/coach-boarding-400.webp 400w, /assets/img/coach-boarding-800.webp 800w" sizes="(max-width:900px) 90vw, 640px" width="800" height="800" alt="Two players with their paddles stepping aboard the motorcoach"></figure>
  </div>
</header>
<section class="guide">
  <div class="wrap glayout">
  <div class="gmain">
    <span class="script">It&rsquo;s as easy as posting to your socials</span>
    <h2>How rallying a group works.</h2>
    <ol class="gsteps">
      <li><strong>Fill in the form.</strong> Your name, email and phone. You don&rsquo;t need to pick a departure or pay anything to start.</li>
      <li><strong>Get your rally kit right away.</strong> Your own rally page, share posts for Facebook, text and email, and a printable flyer for your club&rsquo;s bulletin board.</li>
      <li><strong>Post it.</strong> Friends open your rally page and tick every departure they could make. Ticking a box isn&rsquo;t a booking: nobody pays or commits to anything until they book.</li>
      <li><strong>The first date anyone books is the one.</strong> Your rally travels together on one departure: the first of your dates that anyone books, you included. Everyone who picked it gets your group code.</li>
      <li><strong>Save together.</strong> Your rally group gets a group discount that grows with every guest who books with your code. There&rsquo;s no minimum group size, and your rally page shows where the discount stands.</li>
    </ol>
    <p class="gnote">Every booking in a rally group is an ordinary booking under our <a href="https://pickle.tours/booking-terms">booking terms</a>. The group program and our <a href="https://pickle.tours/clubs">club program</a> don&rsquo;t combine: each booking uses one or the other.</p>

    <div class="booked" id="booked">
      <h2>Already booked?</h2>
      <p>You can still rally a group. Tell us your departure in the form, and your rally page will point friends to it.</p>
      <p><a class="btn" href="#start">Get my rally kit</a></p>
    </div>

    <div class="gform-card" id="start">
      <h2>Get my rally kit</h2>
      <form class="gform" data-kind="leader" method="POST" action="/api/rally/start" novalidate>
        <input class="hp" type="text" name="bot-field" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="req-note"><span class="req">*</span> Required</p>
        <div class="grid">
          <div class="field"><label for="l-nm">Your name <span class="req">*</span></label><input id="l-nm" name="name" autocomplete="name" maxlength="120" required></div>
          <div class="field"><label for="l-em">Email <span class="req">*</span></label><input id="l-em" name="email" type="email" autocomplete="email" maxlength="200" required></div>
        </div>
        <div class="grid">
          <div class="field"><label for="l-ph">Phone <span class="opt">(optional)</span></label><input id="l-ph" name="phone" type="tel" autocomplete="tel" maxlength="40"></div>
          <div class="field"><label for="l-sz">Friends you expect <span class="opt">(a guess is fine)</span></label>
            <select id="l-sz" name="size"><option value="">Not sure yet</option><option>1 to 5</option><option>6 to 11</option><option>12 to 23</option><option>24 or more</option></select></div>
        </div>
        <div class="grid">
          <div class="field"><label for="l-dp">Departure you&rsquo;re hoping for <span class="opt">(optional)</span></label>
            <select id="l-dp" name="departure"><option value="">Let my friends decide</option>{opts}</select></div>
          <div class="field"><label for="l-bk">Booked your own seat? <span class="opt">(optional)</span></label>
            <select id="l-bk" name="booked"><option value="">Choose one</option><option>Yes</option><option>Not yet</option></select></div>
        </div>
        <div class="field"><label for="l-gr">Message for your group&rsquo;s rally page <span class="req">*</span></label><textarea id="l-gr" name="rally_message" rows="3" maxlength="500" required placeholder="e.g. Tuesday night league, who&rsquo;s up for Route 66? Tick the dates you could make."></textarea></div>
        <label class="check" style="align-items:flex-start"><input type="checkbox" name="terms" value="yes" required> <span>I accept the <a href="https://pickle.tours/group-organizer-terms" target="_blank" rel="noopener">Group Organizer Program Terms</a>. <span class="req">*</span></span></label>
        {TURNSTILE}
        <button type="submit">Get my rally kit</button>
        <p role="status" aria-live="polite"></p>
      </form>
    </div>

    <p class="gnote">Questions? Call or text <a href="tel:+18887743465">1-888-774-DINK</a>, or email <a href="mailto:hello@pickle.tours">hello@pickle.tours</a>.</p>
  </div>

  <aside class="gblock" id="block">
    <h2>Just want to purchase a block of seats for your group?</h2>
    <p class="gblock-lede">Bundled prices available for groups of 12 or more.</p>
    <form class="gform" data-kind="block" method="POST" action="/api/contact" novalidate>
      <input class="hp" type="text" name="bot-field" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="field"><label for="b-nm">Your name</label><input id="b-nm" name="name" autocomplete="name" maxlength="120" required></div>
      <div class="field"><label for="b-em">Email</label><input id="b-em" name="email" type="email" autocomplete="email" maxlength="200" required></div>
      <div class="field"><label for="b-ph">Phone</label><input id="b-ph" name="phone" type="tel" autocomplete="tel" maxlength="40" required></div>
      <fieldset class="rooms"><legend>Rooms needed</legend>
        <div class="rgrid">
          <div class="field"><label for="b-r1">Two players</label><input id="b-r1" name="rooms_two" type="number" min="0" max="100" inputmode="numeric" placeholder="0"></div>
          <div class="field"><label for="b-r2">One player</label><input id="b-r2" name="rooms_one" type="number" min="0" max="100" inputmode="numeric" placeholder="0"></div>
          <div class="field"><label for="b-r3">One player plus companion</label><input id="b-r3" name="rooms_companion" type="number" min="0" max="100" inputmode="numeric" placeholder="0"></div>
        </div>
        <p class="rtotal" aria-live="polite">Enter how many rooms of each type. Blocks start at 12 guests.</p>
      </fieldset>
      <div class="field"><label for="b-dp">Departure</label>
        <select id="b-dp" name="departure" required><option value="">Choose one</option><option value="several">More than one (tell us below)</option>{opts}</select></div>
      <div class="field"><label for="b-nt">Anything else <span class="opt">(optional)</span></label><textarea id="b-nt" name="notes" rows="2" maxlength="2000"></textarea></div>
      {TURNSTILE}
      <button type="submit">Contact us about a block</button>
      <p role="status" aria-live="polite"></p>
    </form>
    <p class="gnote"><a href="https://pickle.tours/block-terms">Block seat terms</a></p>
  </aside>
  </div>
</section>
{GROUPS_JS}
{signups()}{cta("groups")}"""
    ld = [crumbs([("Route 66 Pickleball Tour", "/"), ("Groups", path)])]
    return path, page(path, title, desc, body, ld)


def write(path, content):
    f = ROOT / (path.lstrip("/") + ".html")
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(content, encoding="utf-8")
    return path


def sitemap(paths):
    home = re.search(r"<url><loc>https://route66pickleballtour.com/</loc>.*?</url>",
                     (ROOT / "sitemap.xml").read_text(encoding="utf-8"), re.S).group(0)
    paths = list(paths) + [p for p in ("/availability",) if p not in paths]  # built by tools/build_availability.py
    urls = "\n".join(f"  <url><loc>{SITE}{p}</loc><changefreq>monthly</changefreq><priority>{'0.8' if p == '/itinerary' else '0.7'}</priority></url>" for p in paths)
    (ROOT / "sitemap.xml").write_text(f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  {home}
{urls}
</urlset>
""", encoding="utf-8")


def site_shell():
    """Write netlify/lib/site-shell.mts: the site's look (styles, menu, footer, On the Road) for pages the
    rally functions draw on request, so they always match the built pages. Generated; edit this script, not the file."""
    deps = [{"code": c, "dir": "Westbound" if is_west(c) else "Eastbound", "start": a, "end": b,
             "label": f"{'Westbound' if is_west(c) else 'Eastbound'}: {a} to {b}, 2027",
             "route": "Chicago to Santa Monica" if is_west(c) else "Santa Monica to Chicago"} for c, a, b in DEPARTURES]
    consts = {
        "CSS": BASE_CSS + EXTRA_CSS, "NAV": nav(), "FOOTER": FOOTER, "GTM_HEAD": GTM_HEAD, "GTM_BODY": GTM_BODY,
        "OTR_SECTION": OTR_SECTION, "CLUB_JS": CLUB_JS, "SHARE_IMG": SHARE_IMG,
    }
    out = ["// Generated by tools/build_pages.py from index.html. Do not edit by hand: change the builder, then rebuild.\n"]
    for k, v in consts.items():
        out.append(f"export const {k} = {json.dumps(v, ensure_ascii=False)};\n")
    out.append("export interface Departure { code: string; dir: string; start: string; end: string; label: string; route: string }\n")
    out.append(f"export const DEPARTURES: Departure[] = {json.dumps(deps, ensure_ascii=False)};\n")
    (ROOT / "netlify" / "lib" / "site-shell.mts").write_text("".join(out), encoding="utf-8")


if __name__ == "__main__":
    site_shell()
    built = [write(*itinerary_page()), write(*faq_page()), write(*info_session_page()), write(*groups_page())]
    built += [write(*city_page(c, i)) for i, c in enumerate(D.CITIES)]
    sitemap(built)
    print("built", len(built), "pages:", ", ".join(built))
