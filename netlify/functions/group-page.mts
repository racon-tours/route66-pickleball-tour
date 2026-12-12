import type { Context, Config } from "@netlify/functions";
import { groupBySlug, longDate, TOURS, esc, type Group } from "../lib/groups.mts";

/**
 * route66pickleballtour.com/group/<slug> — a Group Leader's page (see netlify/lib/groups.mts).
 * Names the $500-per-person discount but never shows the code: visitors request it by email
 * (POST /api/group-code), and MailerLite sends it. The booking widget shows only this group's
 * departure. noindex: these pages are shared by the leader, not found by search.
 */

const FOOT = `<footer class="pdt-foot">
  <div class="wrap pdt-grid">
    <p class="pdt-legal">Pickle Dot Tours | St. Louis, MO USA<br>CA Registered Seller of Travel CST 2175274-50<br>WA Seller of Travel UBI 606297094<br>Fla. Seller of Travel Reg. No. ST150318<br>Registration as a Seller of Travel does not constitute approval by the State of California.<br>&copy; 2026 Nichols &amp; Company</p>
    <div class="pdt-right">
      <nav aria-label="Footer"><a href="/">The Route 66 tour</a> <a href="/itinerary">Itinerary</a> <a href="/faq">FAQ</a> <a href="https://pickle.tours/privacy">Privacy</a> <a href="https://pickle.tours/terms">Terms</a></nav>
      <p class="sot-phone"><a href="mailto:hello@pickle.tours">hello@pickle.tours</a> &middot; <a href="tel:+18887743465">Call or text 1-888-774-DINK</a></p>
      <img class="pdt-logo" src="/assets/pdt-wordmark-optic.png" alt="Pickle Dot Tours" width="640" height="164">
    </div>
  </div>
</footer>`;

const CSS = `
:root{--red:#D40000;--blue:#0135A4;--ink:#2E2925;--cream:#FEEFD0;--tan:#F0B478;--optic:#E7FB20}
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Atkinson Hyperlegible Next',system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ink);font-size:18px;line-height:1.7;
  background:#F5DFA9 url(/assets/kimp/parchment-tile.webp) center top/100% auto repeat-y}
a{color:var(--blue)}
.wrap{max-width:52rem;margin:0 auto;padding:0 20px}
header{text-align:center;padding:3rem 0 1rem}
.badge{width:140px;height:auto;margin:0 auto 1.2rem;display:block;filter:drop-shadow(0 6px 14px rgba(0,0,0,.25))}
.label{display:inline-block;font-family:'Yesteryear',cursive;font-size:1.6rem;color:#000;background:#fff;padding:.05em .55em .1em;
  border-radius:40% 55% 45% 60%/60% 40% 55% 45%;line-height:1.2}
h1{font-family:'Passion One','Arial Black',sans-serif;font-weight:700;color:var(--red);font-size:clamp(2.2rem,6vw,3.6rem);line-height:1.05;margin:.8rem 0 .8rem}
h2{font-family:'Passion One','Arial Black',sans-serif;font-weight:700;color:var(--blue);font-size:clamp(1.7rem,4vw,2.4rem);line-height:1.1;margin:0 0 .6rem}
.dep{font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:1.3rem}
.card{background:var(--cream);border:3px solid var(--ink);border-radius:14px;padding:1.6rem 1.6rem 1.8rem;margin:1.8rem 0;box-shadow:6px 6px 0 rgba(46,41,37,.25)}
.offer{font-family:'Passion One','Arial Black',sans-serif;font-size:clamp(2rem,6vw,3rem);color:var(--red);line-height:1}
form{display:grid;gap:.9rem;margin-top:1rem;max-width:30rem}
label.f{font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:1rem;display:grid;gap:.25rem}
input[type=text],input[type=email]{font:400 1.05rem 'Atkinson Hyperlegible Next',system-ui,sans-serif;padding:.7rem .9rem;border:2px solid var(--ink);border-radius:8px;background:#fff}
.btn{display:inline-block;font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:1.3rem;
  text-decoration:none;background:var(--red);color:#fff;border:0;border-radius:64px;padding:.55em 1.6em;cursor:pointer;justify-self:start}
.btn:hover{filter:brightness(1.08)}.btn:focus-visible{outline:3px solid var(--blue);outline-offset:3px}
.hint{font-size:15px;color:#5B524A}
.sent{background:var(--blue);color:#fff;border-radius:10px;padding:1rem 1.2rem;margin-top:1rem;font-weight:700}
.err{background:var(--red);color:#fff;border-radius:10px;padding:1rem 1.2rem;margin-top:1rem;font-weight:700}
.hp{position:absolute;left:-5000px}
ul.inc{margin:.6rem 0 0 1.2rem}
.ta-widget{margin-top:1rem;min-height:160px}
.pdt-foot{background:var(--ink);color:#E4E2D9;padding:clamp(32px,4vw,64px) 0;font-size:clamp(.85rem,.95vw,1.05rem);line-height:1.6;margin-top:3rem}
.pdt-foot .wrap{max-width:1200px}
.pdt-grid{display:grid;grid-template-columns:1fr;gap:24px}
.pdt-right{text-align:right;justify-self:end}.pdt-legal{order:2;margin:0}
.pdt-right nav a,.sot-phone a{font-family:'Barlow Condensed',sans-serif;font-weight:600;text-transform:uppercase;text-decoration:none;font-size:clamp(1rem,1.25vw,1.5rem);color:#E4E2D9;margin-left:20px}
.sot-phone a{color:var(--optic)}
.pdt-logo{display:block;width:220px;max-width:100%;height:auto;margin:16px 0 0 auto}
@media (max-width:900px){.pdt-right{text-align:left;justify-self:start}.pdt-right nav a{margin:0 16px 0 0}.pdt-logo{margin-left:0}}
`;

function page(g: Group, state: string) {
  const t = TOURS[g.dir];
  const name = esc(g.group);
  const when = esc(longDate(g.date));
  const month = g.date.slice(0, 7).replace("-", "_");
  const notice =
    state === "sent"
      ? `<p class="sent" role="status">Check your inbox. Your code is on its way to you. If you don't see it in a few minutes, look in your spam or promotions folder.</p>`
      : state === "error"
        ? `<p class="err" role="alert">Something went wrong sending your code. Please try again, or email hello@pickle.tours and we'll send it to you.</p>`
        : "";
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Travel with ${name} — Route 66 Pickleball Tour</title>
<meta name="robots" content="noindex,nofollow">
<meta name="description" content="Join ${name} on the Route 66 Pickleball Tour, ${when}.">
<link rel="icon" href="/assets/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="/assets/favicon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Passion+One:wght@700&family=Barlow+Condensed:wght@600;700&family=Yesteryear&family=Atkinson+Hyperlegible+Next:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<style>${CSS}</style>
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-M5XQRL26');</script>
</head><body>
<header class="wrap">
  <a href="/"><img class="badge" src="/assets/route66-pickleball-tour-logo.png" alt="Route 66 Pickleball Tour" width="804" height="883"></a>
  <p class="label">You're invited</p>
  <h1>Travel Route 66 with ${name}</h1>
  <p class="dep">${when} &middot; ${esc(t.name)}, ${esc(t.route)}</p>
</header>
<main class="wrap">
  <section class="card" id="code">
    <p class="offer">$500 off per person</p>
    <h2>Get your group code</h2>
    <p>Booking with ${name}? Tell us where to send your code. It takes $500 off per person at checkout and works only on the ${when} departure.</p>
    ${notice}
    ${state === "sent" ? "" : `<form method="POST" action="/api/group-code">
      <input type="hidden" name="group" value="${esc(g.slug)}">
      <label class="hp" aria-hidden="true">Leave this empty <input type="text" name="bot-field" tabindex="-1" autocomplete="off"></label>
      <label class="f">First name <input type="text" name="name" autocomplete="given-name" maxlength="60"></label>
      <label class="f">Email <input type="email" name="email" required autocomplete="email" maxlength="200"></label>
      <button class="btn" type="submit">Email me my code</button>
      <p class="hint">We'll email your code and a couple of notes about the trip. Unsubscribe anytime. <a href="https://pickle.tours/privacy">Privacy</a></p>
    </form>`}
  </section>
  <section class="card">
    <h2>Your seat includes</h2>
    <ul class="inc">
      <li>The motorcoach and ten nights of hotels along Route 66</li>
      <li>All ten pickleball sessions, with club-pro coaching</li>
      <li>Breakfast and lunch every day, the Kickoff Reception and the Farewell Happy Hour</li>
    </ul>
    <p class="hint" style="margin-top:.8rem">Airfare and dinners are on you. A $500 deposit holds your seat, and the balance is due 75 days before departure. <a href="https://pickle.tours/booking-terms">Booking terms</a> &middot; <a href="/itinerary#${t.name.toLowerCase()}">See the itinerary</a></p>
  </section>
  <section class="card" id="book">
    <h2>Book the group's departure</h2>
    <p>Have your code ready, then pick <strong>Book Now</strong>.</p>
    <div class="ta-widget" id="ta-group"></div>
  </section>
</main>
${FOOT}
<script type="module">
  /* Tour Amigo departures widget, limited to this group's month, then trimmed to its one departure. */
  import { initDeparturesWidget } from 'https://pickletours.touramigo.com/static/build/js/components/widget.js';
  const DATE = ${JSON.stringify(g.date)};
  const host = document.getElementById('ta-group');
  initDeparturesWidget('#ta-group', { supplier: 'pickledottours', supplier_reference: ${JSON.stringify(t.ref)}, month: ${JSON.stringify(month)} });
  function trim() {
    const root = host.shadowRoot; if (!root) return;
    root.querySelectorAll('#dateButtons, #upcomingDates .alternateDates, .btn-month').forEach(el => { el.style.display = 'none'; });
    root.querySelectorAll('a[href*="date="]').forEach(a => {
      const d = new URL(a.getAttribute('href'), 'https://x').searchParams.get('date');
      if (d && d !== DATE) { const row = a.closest('.row.w-100') || a.closest('.row'); if (row) row.style.display = 'none'; }
    });
  }
  const timer = setInterval(() => { if (host.shadowRoot) { clearInterval(timer); new MutationObserver(trim).observe(host.shadowRoot, { childList: true, subtree: true }); trim(); } }, 100);
  host.addEventListener('click', () => { (window.dataLayer = window.dataLayer || []).push({ event: 'begin_checkout', direction: ${JSON.stringify(t.name.toLowerCase())}, gl_group: ${JSON.stringify(g.slug)} }); });
</script>
</body></html>`;
}

const NOT_FOUND = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="robots" content="noindex"><title>Page not found</title></head>
<body style="font-family:system-ui,sans-serif;text-align:center;padding:4rem 1rem"><h1>We couldn't find that group page.</h1>
<p><a href="/">See the Route 66 Pickleball Tour</a> or email <a href="mailto:hello@pickle.tours">hello@pickle.tours</a>.</p></body></html>`;

export default async (req: Request, ctx: Context) => {
  const slug = (ctx.params?.slug ?? "").toLowerCase();
  const g = /^[a-z0-9-]{2,60}$/.test(slug) ? groupBySlug(slug) : null;
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  if (!g) return new Response(NOT_FOUND, { status: 404, headers });
  const s = new URL(req.url).searchParams.get("sent");
  const state = s === "1" ? "sent" : s === "error" ? "error" : "";
  return new Response(page(g, state), { headers });
};

export const config: Config = { path: "/group/:slug" };
