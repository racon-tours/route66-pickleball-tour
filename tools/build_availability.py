#!/usr/bin/env python3
"""Build /availability (availability.html) from index.html (Mike, 21 Dec 2026).

Mike's plan: the pop-up's email has a "Tour Prices & Availability" button to /availability, a page that is "just the
booking section of the homepage with otr and zoom ctas". So this page is the home page's head, nav and footer with only
three sections: #book, On the Road (#country) and the Tuesday info session (#info-session). Each date row lists every
fare type (Mike, 21 Dec 2026) in place of the home page's "from $X pp", written in from WeTravel twice a day by tools/update_prices.mjs (2 Jan 2027). Re-run after changing the home page's booking section:

    python3 tools/build_availability.py

A link with ?c=<token> (from the email) confirms the reader into Postcards from the Kitchen via /api/avail-confirm.
NOINDEX: while the pop-up is switched off the page carries noindex and is left out of sitemap.xml. Set INDEX = True
when the pop-up goes live.
"""
import pathlib, re

INDEX = True
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / "index.html").read_text(encoding="utf-8")

def cut(start, end):
    a = src.index(start); b = src.index(end, a) + len(end)
    return src[a:b]

head = src[: src.index('<main id="main">')]
book = cut('<section class="book" id="book">', "</section>")
otr = cut('<section class="country" id="country">', "</section>")
live = cut('<section class="live" id="info-session">', "</section>")
tail = src[src.index('<footer class="pdt-foot">'):]

title = "Route 66 Pickleball Tour prices and availability | 2027 departures"
desc = "Current prices and open departures for the 2027 Route 66 Pickleball Tour, westbound and eastbound, March to October 2027."
url = "https://route66pickleballtour.com/availability"
head = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", head, count=1, flags=re.S)
head = re.sub(r'(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*"', lambda m: m.group(1) + desc + '"', head)
head = re.sub(r'(<meta (?:property|name)="(?:og:title|twitter:title)" content=")[^"]*"', lambda m: m.group(1) + title + '"', head)
head = head.replace('<link rel="canonical" href="https://route66pickleballtour.com/">', f'<link rel="canonical" href="{url}">')
head = head.replace('<meta property="og:url" content="https://route66pickleballtour.com/">', f'<meta property="og:url" content="{url}">')
head = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', "", head, count=1, flags=re.S)
if not INDEX:
    head = head.replace("<title>", '<meta name="robots" content="noindex, follow">\n<title>', 1)
# Nav links point at home page sections.
for a in ("#route", "#tournament", "#comfort", "#hosts"):
    head = head.replace(f'href="{a}"', f'href="/{a}"')
extra_css = """<style>
.av-note{display:none;max-width:760px;margin:0 auto 18px;background:#E7FB20;color:#04421D;border-radius:14px;padding:12px 18px;font-weight:700;text-align:center}
.av-note.on{display:block}
.book{padding-top:56px}
</style>
</head>"""
head = head.replace("</head>", extra_css, 1)


book = book.replace('<div class="wrap">', '<div class="wrap">\n    <p class="av-note" id="av-note" role="status"></p>', 1)

# No sign-up pop-up on /availability (Mike, 23 Dec 2026; reverses 21 Dec). The page shows the prices itself.
popup_tag = '<script src="/assets/availability-popup.js" defer></script>\n'
assert tail.count(popup_tag) == 1
tail = tail.replace(popup_tag, '', 1)
confirm_js = """<script>
/* Link from the pop-up email: /availability?c=<token>. Posting it confirms the reader into Postcards from the Kitchen. */
(function(){
  var q; try{q=new URLSearchParams(location.search)}catch(e){return}
  var t=q.get('c'); if(!t)return;
  window.pdtAvailConfirm=true;
  try{localStorage.setItem('pdt-avail-popup','{"done":1}')}catch(e){}
  if(!window.fetch)return;
  try{q.delete('c');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}catch(e){}
  fetch('/api/avail-confirm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({t:t})})
    .then(function(r){return r.json()}).then(function(d){
      if(!d||!d.ok)return;
      var n=document.getElementById('av-note');
      if(n){n.textContent='You\\u2019re in. Updated pricing and availability will come weekly in Postcards from the Kitchen.';n.className='av-note on'}
      window.dataLayer=window.dataLayer||[];window.dataLayer.push({event:'avail_confirm'});
    }).catch(function(){});
})();
</script>
</body>"""
tail = tail.replace("</body>", confirm_js, 1)

# The home page shows every fare type on each row too (Mike, 29 Dec 2026), so its rows and styles carry over as they are.

# Zoom before On the Road: readers here have questions (Mike, 24 Dec 2026).
page = head + '<main id="main">\n' + book + "\n\n" + live + "\n\n" + otr + "\n</main>\n\n" + tail
(ROOT / "availability.html").write_text(page, encoding="utf-8")
print("wrote availability.html", len(page))
