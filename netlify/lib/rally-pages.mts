/** HTML for rally pages, drawn on request in the Route 66 site's own look (site-shell.mts is generated from index.html). */
import { CSS, NAV, FOOTER, GTM_HEAD, GTM_BODY, OTR_SECTION, CLUB_JS, SHARE_IMG, DEPARTURES } from "./site-shell.mts";
import {
  type GroupState, Organizer, Join, GROUP_MIN, esc, depText, depShort, rallyUrl, flyerUrl, postText, shareText, tagged, niceDate, groupOf,
  isLive, TEST_SITEKEY, OutboxMail, base, DEP, bookingOpen, bookingPlatform, wetravelUrl, TA_REF, isWest, countText, orgDates, joinableDates,
  isRateRally, rallyDeparture, launchOn, LAUNCH_OFF, currentRate, currentSavings, rateCount, groupRate, RATE_STEP, RATE_CAP, balanceDateText, pastBalance, balanceReached,
  isCodeRally,
} from "./rally.mts";
import { rateCodesOn } from "./rally-code.mts";
import { weeklyOn } from "./rally-weekly.mts";

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const BOOKING_TERMS = "https://pickle.tours/booking-terms";

const SITEKEY = "0x4AAAAAAGbYUhyRvoy0v589";

export const RALLY_CSS = `
  .guide .wrap.rally-layout{max-width:1280px}
  .rally-layout{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:clamp(24px,4vw,64px);align-items:start}
  .rally-layout .gform-card{margin-top:0;position:sticky;top:16px}
  .gform .dep{display:flex;gap:.55rem;align-items:center;font-family:inherit;text-transform:none;letter-spacing:0;color:var(--ink);font-weight:400;font-size:1rem;margin:0 0 .35rem}
  .gform .dep input{width:1.15rem;height:1.15rem;accent-color:var(--blue);flex:0 0 auto}
  .gform .depcols{display:grid;grid-template-columns:1fr 1fr;gap:0 1.2rem}
  .gform fieldset{border:0;padding:0;margin:0 0 1rem}
  .gform .rm{margin:-.35rem 0 1rem;padding:.75rem .9rem;background:#f4efe6;border-radius:8px}
  .gform .rm .dep{margin:0}
  .gform .optin{display:flex;gap:.55rem;align-items:flex-start;margin:.9rem 0;font-size:.92rem;line-height:1.4}
  .gform .optin input{margin-top:.2rem;flex:none}
  .sub-hero > .wrap.hero-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(28px,4vw,72px);align-items:center}
  .pitch{background:rgba(255,255,255,.08);border:1px solid rgba(254,239,208,.28);border-radius:28px;padding:clamp(22px,2.6vw,40px);color:var(--cream)}
  .pitch-photo{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;object-position:50% 45%;border-radius:18px;margin:0 0 1.1rem}
  .pitch-kicker{display:block;font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.14em;font-size:.95rem;color:var(--optic);margin-bottom:.5rem}
  .pitch h2{color:#fff;font-size:clamp(1.6rem,2.3vw,2.5rem);line-height:1.08;margin:0 0 .8rem}
  .pitch p{margin:0 0 1rem;font-size:clamp(1rem,1.1vw,1.15rem)}
  .pitch ul{list-style:none;margin:0 0 1.1rem;padding:0;display:grid;gap:.55rem}
  .pitch li{position:relative;padding-left:1.7rem;font-weight:700}
  .pitch li::before{content:"";position:absolute;left:0;top:.3em;width:1.05rem;height:1.05rem;border-radius:50%;background:var(--optic) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 12.5l4 4 8-9' fill='none' stroke='%230135A4' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/70% no-repeat}
  .pitch .pitch-small{font-size:.95rem;opacity:.9;margin:0}
  .pitch a{color:#fff}
  @media(max-width:960px){.sub-hero > .wrap.hero-grid{grid-template-columns:1fr}}
  .sub-hero .freeseat{font-size:.95rem;opacity:.9;margin:.2rem 0 1.2rem}
  .gform .rm small{display:block;margin:.35rem 0 0 1.7rem;color:#6b625b;font-size:.85rem;line-height:1.4}
  .owncta{margin:.2rem 0 1rem;padding:.6rem .85rem;border-left:4px solid var(--red);background:#fdf0e6;font-size:.95rem;line-height:1.45}
  .owncta a{font-weight:700;color:var(--blue)}
  .rmcount{margin:0 0 1rem;padding:.6rem .85rem;border-left:4px solid var(--blue);background:#eef4fa;font-size:.95rem;line-height:1.45}
  .gform legend{font-family:'Passion One','Arial Black',sans-serif;color:var(--red);font-size:1.35rem;margin-bottom:.4rem}
  .gform h3{font-family:'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.08em;font-size:1rem;color:var(--blue);margin:.2rem 0 .4rem}
  .share-strip{margin-top:1rem}.share-lead{font-weight:700;display:block;margin-bottom:.45rem}
  .cta{display:inline-flex;align-items:center;gap:.55rem;font-family:'Barlow Condensed',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:clamp(1.25rem,1.6vw,1.6rem);line-height:1;padding:.7em 1.6em;border-radius:999px;border:0;cursor:pointer;text-decoration:none;background:var(--optic,#E7FB20);color:#04421D;box-shadow:0 4px 0 #04421D;transition:transform .12s,box-shadow .12s,filter .12s}
  .cta:hover{filter:brightness(1.05);transform:translateY(-2px);box-shadow:0 6px 0 #04421D}
  .cta:active{transform:translateY(2px);box-shadow:0 1px 0 #04421D}
  .cta:focus-visible{outline:3px solid #fff;outline-offset:3px}
  .cta svg{width:1.05em;height:1.05em;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
  .cta-red{background:var(--red);color:#fff;box-shadow:0 4px 0 #7a0000;width:100%;justify-content:center}
  .cta-red:hover{box-shadow:0 6px 0 #7a0000}.cta-red:active{box-shadow:0 1px 0 #7a0000}
  .cta:disabled{opacity:.6;cursor:wait}
  .rshare-btns{display:flex;flex-wrap:wrap;gap:.55rem}
  .shb{display:inline-flex;align-items:center;gap:.45rem;font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.05em;font-size:1.02rem;line-height:1;padding:.62em 1.1em;border-radius:999px;border:0;cursor:pointer;text-decoration:none;color:#fff;box-shadow:0 2px 0 rgba(0,0,0,.18);transition:transform .12s,filter .12s}
  .shb:hover{filter:brightness(1.1);transform:translateY(-1px)}.shb:active{transform:translateY(1px);box-shadow:none}
  .shb:focus-visible{outline:3px solid #E7FB20;outline-offset:2px}
  .shb svg{width:1.1em;height:1.1em;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
  .shb-native{background:var(--red)}.shb-mail{background:var(--blue)}.shb-fb{background:#1877F2}
  .shb-native{display:none}html.is-phone .shb-native{display:inline-flex}html.is-phone .shb-mail,html.is-phone .shb-fb{display:none}
  .shb-copy{background:#fff;color:var(--ink);box-shadow:inset 0 0 0 2px var(--ink)}
  .sub-hero .shb{box-shadow:0 2px 0 rgba(0,0,0,.3)}
  .sub-hero .shb-mail{background:var(--cream);color:var(--blue)}
  .sub-hero .shb-copy{background:transparent;color:var(--cream);box-shadow:inset 0 0 0 2px var(--cream)}
  .sub-hero .sh-msg{color:#E7FB20}
  .orgnote{position:relative;max-width:34rem;margin:1.1rem 0 1.2rem;background:#fff;color:var(--ink);border-radius:18px;padding:1rem 1.2rem;box-shadow:0 6px 18px rgba(0,0,0,.12);border-left:6px solid var(--red)}
  .orgnote::after{content:"";position:absolute;left:28px;bottom:-12px;border:12px solid transparent;border-top-color:#fff;border-bottom:0}
  .orgnote .who{font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:.9rem;color:var(--red);margin:0 0 .3rem}
  .orgnote q{display:block;font-size:1.15rem;line-height:1.45;quotes:"\\201C" "\\201D"}
  .rmsg{font-weight:700;color:var(--blue);min-height:1.4em;margin:.6rem 0 0}
  .rshare{margin-top:1.25rem;padding:1.1rem 1.25rem;border:2px dashed var(--red);border-radius:14px;background:#FFF6E3}.rshare h2{margin-top:0}
  .tally{width:100%;border-collapse:collapse;margin:1rem 0}.tally th,.tally td{text-align:left;padding:.5rem .6rem;border-bottom:1px solid rgba(0,0,0,.12);vertical-align:top}
  .ainfo{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:.55rem 1.2rem;margin:0 0 .6rem;padding:.75rem .9rem;background:rgba(1,53,164,.05);border-radius:12px}.ainfo div{min-width:0}.ainfo dt{font-family:'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.06em;font-size:.8rem;color:#555}.ainfo dd{margin:.1rem 0 0;overflow-wrap:anywhere}
  .tally th{font-family:'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.06em;font-size:.95rem}
  .bar{height:10px;border-radius:6px;background:rgba(1,53,164,.15);overflow:hidden;min-width:120px}.bar i{display:block;height:100%;background:var(--blue)}
  .simgs{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:1.1rem;margin:1rem 0}
  .simg{background:#fff;border-radius:14px;padding:.8rem;box-shadow:0 2px 10px rgba(0,0,0,.08);display:flex;flex-direction:column;gap:.6rem}
  .simg img{width:100%;height:220px;object-fit:contain;background:#FFF4E0;border-radius:8px}
  .simg h3{font-family:'Barlow Condensed',sans-serif;font-size:1.15rem;margin:0}.simg p{margin:0;font-size:.92rem}
  .simg .rshare-btns{display:flex;flex-wrap:wrap;gap:.45rem}.shb-pin{background:#E60023}
  .postbox{background:#fff;border-left:6px solid var(--red);padding:.9rem 1.1rem;border-radius:10px;white-space:pre-wrap}
  .hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
  .bookgrp{background:#fff;border:3px solid var(--red);border-radius:18px;padding:1.1rem 1.25rem;margin:0 0 1.25rem;box-shadow:0 6px 18px rgba(0,0,0,.08)}
  .bookgrp h2{margin:0 0 .3rem}.bookgrp ol{margin:.4rem 0 .8rem;padding-left:1.2rem}.bookgrp li{margin:.2rem 0}
  .bookgrp .when{font-weight:700;color:var(--blue)}.bookgrp .ta-widget{margin-top:.6rem}
  .opengrp{display:inline-block;background:#E7FB20;color:#04421D;font-weight:700;border-radius:12px;padding:.5rem .9rem;margin:.2rem 0 .8rem}
  .opengrp a{color:#04421D}
  .ratenote{display:inline-block;background:#fff;color:var(--ink);border-radius:12px;padding:.55rem .95rem;margin:.2rem 0 .9rem;font-size:1rem;line-height:1.45;border-left:6px solid var(--optic,#E7FB20)}
  .ratenote strong{color:var(--red)}
  .bookdate{margin:1.1rem 0 0;padding:1rem 1.1rem;border:2px solid var(--red);border-radius:14px;background:#fff}
  .bookdate h3{margin:0 0 .3rem}.bookdate p{margin:0 0 .5rem;font-size:.95rem;line-height:1.45}
  .bookdates{list-style:none;padding:0;margin:.4rem 0 0}
  .bookdates li{display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:.45rem 0;border-top:1px solid rgba(0,0,0,.08)}
  .bookbtn{background:var(--red);flex:0 0 auto}
  @media(max-width:960px){.rally-layout{grid-template-columns:1fr}.rally-layout .gform-card{position:static}}
  @media(max-width:620px){.gform .depcols{grid-template-columns:1fr}}
`;

const TEST_BAR = `<div style="background:#2E2925;color:#FFF6E3;text-align:center;padding:.5rem 1rem;font-size:.9rem;position:relative;z-index:50">Test copy. Nothing here is live and no real emails go out. <a href="/rally-outbox" style="color:#FFD36B">See the test emails</a></div>`;

export function page(title: string, desc: string, body: string, opts: { noindex?: boolean; tail?: string; url?: string; analytics?: boolean; image?: string } = {}) {
  const analytics = opts.analytics !== false && isLive();
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${opts.noindex !== false ? '<meta name="robots" content="noindex,nofollow">' : ""}
<link rel="icon" href="/assets/favicon-32.png" sizes="32x32">
<link rel="icon" href="/assets/favicon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/favicon-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pickle Dot Tours">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${opts.url ? `<meta property="og:url" content="${esc(opts.url)}">` : ""}
<meta property="og:image" content="${esc(opts.image ?? SHARE_IMG)}">${opts.image ? '\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">' : ""}
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Passion+One:wght@700&family=Barlow+Condensed:wght@600;700;800&family=Atkinson+Hyperlegible+Next:ital,wght@0,400;0,700;1,400&family=Yesteryear&display=swap" rel="stylesheet">
<style>${CSS}${RALLY_CSS}</style>
${analytics ? GTM_HEAD : ""}
</head>
<body>${isLive() ? "" : TEST_BAR}
${analytics ? GTM_BODY : ""}
${NAV}
${body}
${FOOTER}
${opts.tail ?? ""}
<script src="/assets/sticky-nav.js" defer></script>
</body>
</html>
`;
}

/** Organizer share images (made from the club kit look; no prices, so one set serves every organizer). */
export const RALLY_IMG = {
  feed: "/assets/rally/feed.jpg", story: "/assets/rally/story.jpg", pin: "/assets/rally/pin.jpg", link: "/assets/rally/link.jpg",
};

const ICON: Record<string, string> = {
  native: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 7l9 6 9-6"/></svg>',
  fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" fill="currentColor" stroke="none"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/></svg>',
};

export function shareButtons() {
  return `<div class="rshare-btns"><button type="button" class="shb shb-native" data-sh="native">${ICON.native}<span>Share</span></button><a class="shb shb-mail" data-sh="mail" href="#">${ICON.mail}<span>Email</span></a><a class="shb shb-fb" data-sh="fb" href="#" target="_blank" rel="noopener">${ICON.fb}<span>Facebook</span></a><button type="button" class="shb shb-copy" data-sh="copy">${ICON.copy}<span>Copy link</span></button></div>`;
}

/** Share-button behavior. Phones with a share menu get Share + Copy link; computers get Email, Facebook, Copy link.
 *  Every link says which button it came from (?via=...). `prefix` tags where the buttons sit (page, after-signup, org). */
export function shareScript(o: Organizer) {
  const data = JSON.stringify({ url: rallyUrl(o), text: shareText(o, "URL") });
  return `<script>
(function(){var D=${data.replace(/</g, "\\u003c")};
if(navigator.share&&window.matchMedia('(pointer:coarse)').matches){document.documentElement.classList.add('is-phone');}
function T(v){return D.url+'?via='+v;}
function TXT(v){return D.text.replace('URL',T(v));}
function each(k,fn){Array.prototype.forEach.call(document.querySelectorAll('[data-sh="'+k+'"]'),fn);}
function say(el,t){var w=el.closest('[data-share]');var m=w&&w.querySelector('.sh-msg');if(m)m.textContent=t;}
function where(el){var w=el.closest('[data-share]');return (w&&w.getAttribute('data-share'))||'page';}
each('mail',function(a){var p=where(a);a.href='mailto:?subject='+encodeURIComponent("Want to join our Route 66 pickleball trip?")+'&body='+encodeURIComponent(TXT(p+'-email'));});
each('fb',function(a){a.href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(T(where(a)+'-facebook'));});
each('native',function(b){b.addEventListener('click',function(){var v=where(b)+'-share';
  if(navigator.share){navigator.share({title:"Let's rally up on Route 66!",text:TXT(v).replace(' '+T(v),''),url:T(v)}).catch(function(e){if(!e||e.name!=='AbortError')say(b,'Sharing is not available here. Use Copy link.');});}
  else{say(b,'Use one of the buttons beside this one.');}});});
each('copy',function(b){b.addEventListener('click',function(){var u=T(where(b)+'-copy');
  if(navigator.clipboard){navigator.clipboard.writeText(u).then(function(){say(b,'Link copied.');},function(){say(b,u);});}else{say(b,u);}});});
})();
</script>`;
}

/** One direction's column of date boxes, only the dates a friend may tick ("" when that direction has none). */
function boxes(dir: string, allowed: string[]) {
  const ds = DEPARTURES.filter((d) => d.dir === dir && allowed.includes(d.code));
  if (!ds.length) return "";
  const one = allowed.length === 1;
  return `          <div><h3>${dir}</h3>
${ds.map((d) => `            <label class="dep"><input type="checkbox" name="departures" value="${d.code}"${one ? " checked" : ""}> ${esc(d.start)} to ${esc(d.end)}, 2027</label>`).join("\n")}
          </div>`;
}

/** Booking for one departure whose group code is out (Mike, 14 Dec 2026): shown beside the sign-up form, which
 *  is how a guest gets the code. Tour Amigo shows that direction's departures widget with the date called out;
 *  after the switch to WeTravel (BOOKING_PLATFORM=wetravel) it is a button to that departure's own trip. */
function bookPanel(o: Organizer, dep: string, i = 0) {
  const g = o.groups[dep], d = DEP[dep];
  const when = `${esc(depShort(dep))}, ${esc(d.dir.toLowerCase())}`;
  const wt = bookingPlatform() === "wetravel" ? wetravelUrl(dep) : "";
  const widget = bookingPlatform() === "wetravel"
    ? `<p>${wtButton(wt, `Book ${esc(depShort(dep))}`)}</p><p class="gnote">This is the ${when} departure.</p>`
    : `<p class="gnote">In the list below, choose <strong>${when}</strong>.</p><div class="ta-widget" id="ta-${dep}"></div><p class="gnote">List not showing? <a href="/#book">Book on our booking page</a> and choose the same date.</p>`;
  return `<div class="bookgrp"${i === 0 ? ' id="book-group"' : ""}>
    <h2>${g.status === "confirmed" ? "Confirmed" : "Booking is open"}: ${esc(depShort(dep))}</h2>
    <p class="when">${esc(depText(dep))}. ${isRateRally(o) ? "Book any time before the departure, while seats last." : g.short ? "Seats are first come, first served." : `Book by ${esc(niceDate(g.book_by!))}.`}</p>
    ${isRateRally(o) ? `<ol><li><strong>Get your own code.</strong> Sign up below and tick this departure, and we&rsquo;ll email you a code that&rsquo;s yours alone. Already have it? Skip this step.</li>
    <li><strong>Book with your code</strong> whenever you&rsquo;re ready, to take its discount off at checkout. There&rsquo;s no reason to wait: everyone in the group gets the group&rsquo;s final discount before their balance is due.</li></ol>`
    : `<ol><li><strong>Get the group code.</strong> Sign up below and tick this departure, and we&rsquo;ll email you ${esc(o.first)}&rsquo;s code right away. Already have it? Skip this step.</li>
    <li><strong>Book with the code</strong> to get the group price, and pay your deposit.</li></ol>`}
    ${widget}
  </div>`;
}

/** WeTravel pop-up checkout (Mike, 16 Dec 2026): a Book button opens the checkout over our page instead of
 *  leaving for the trip page. The trip ID is the 10 digits at the end of the trip's booking link. A link that
 *  doesn't end that way stays a plain link to it. Needs WT_EMBED_JS on the page. */
const WT_ORG = "2730022", WT_ENV = "https://pickletours.wetravel.com";
export const WT_EMBED_JS = `<script src="https://cdn.wetravel.com/widgets/embed_checkout.js" defer></script>`;
export function wtButton(url: string, label: string) {
  const id = /-(\d{10})\/?$/.exec(url)?.[1];
  if (!id) return `<a class="cta cta-red" href="${esc(url || "/#book")}" target="_blank" rel="noopener">${label}</a>`;
  return `<a class="cta cta-red wtrvl-checkout_button" href="${WT_ENV}/checkout_embed?uuid=${id}&amp;wt_org=${WT_ORG}" data-env="${WT_ENV}" data-version="v0.4" data-uid="${WT_ORG}" data-uuid="${id}">${label}</a>`;
}

function taScript(deps: string[]) {
  return `<script type="module">
import { initDeparturesWidget } from 'https://pickletours.touramigo.com/static/build/js/components/widget.js';
${deps.map((d) => `initDeparturesWidget('#ta-${d}',{supplier:'pickledottours',supplier_reference:'${TA_REF[isWest(d) ? "W" : "E"]}'});`).join("\n")}
</script>`;
}

/** Rate rallies: "How the rally works" on the rally page. */
function rateSteps(name: string, held: string) {
  return `<ol class="gsteps">
      <li><strong>Pick every departure you could make.</strong> Tick all the dates that work for you. It&rsquo;s not a booking, and it costs nothing.</li>
      <li><strong>The first date anyone books is the one.</strong> ${held ? `${name}&rsquo;s rally travels on ${esc(depShort(held))}.` : "Ready to go? Press Book this date under the sign-up form."} A rally travels together on one departure.</li>
      <li><strong>Go ahead and book.</strong> Everyone on the rally&rsquo;s date gets their own code by email. It takes the group&rsquo;s current discount off at checkout. Each booking is an ordinary booking under our <a href="${BOOKING_TERMS}">booking terms</a>, made whenever you&rsquo;re ready, any time before the departure, while seats last.</li>
      <li><strong>Every booking makes the discount bigger.</strong> ${name} earned the group its first ${usd(RATE_STEP)} off per person by starting the rally. Each guest who books adds another ${usd(RATE_STEP)} off for everyone, up to ${usd(RATE_CAP)} per person.</li>
      <li><strong>Everyone gets the final discount.</strong> On the balance date, 75 days before departure${held ? ` (${esc(balanceDateText(held))})` : ""}, we count the bookings and take the difference off each guest&rsquo;s balance before it&rsquo;s due. Booking early never costs you.</li>
    </ol>`;
}

/** Rate rallies: the rally page FAQ. */
function rateFaq(o: Organizer) {
  const q = (s: string, a: string) => `<details><summary>${s}</summary><p>${a}</p></details>`;
  const held = rallyDeparture(o);
  return `<div class="faq-group">${[
    ...(held ? [
      q("Does signing up commit me to anything?", `No. It isn't a booking, and it costs nothing. It gets you your own code to book ${esc(depText(held))} whenever you're ready.`),
    ] : [
      q("Does ticking a date commit me to anything?", "No. It isn't a booking, and it costs nothing. It only tells us which departures you could make."),
      q("Can I tick more than one date?", "Yes, tick every one that works. The group travels together on one departure: the first date anyone books."),
    ]),
    q("How much is the group discount?", `${usd(RATE_STEP)} off per person for ${esc(o.first)} starting the rally, plus ${usd(RATE_STEP)} for each guest who books, up to ${usd(RATE_CAP)} per person. It&rsquo;s ${usd(currentRate(o))} per person right now, so the group is saving ${usd(currentSavings(o))} in all.`),
    q("Should I wait for the discount to grow?", "No, go ahead and book. Everyone in the group gets the group&rsquo;s final discount before their balance is due, however early they booked."),
    q("When does the discount come off?", `Your own code takes the group&rsquo;s discount at the time off at checkout. On the balance date, 75 days before departure, we count the bookings and take any difference off your balance before it&rsquo;s due. After that the discount is final, and anyone who books later gets the final discount with their code.`),
    q("Why do I get my own code?", "Each code carries the discount at the moment it&rsquo;s made, and works once for you, or for you and one more, on the rally&rsquo;s date. Please keep it to yourself. Anyone else who wants to come can sign up on this page and get their own."),
    q("Is there a minimum group size or a deadline?", "No. There&rsquo;s no minimum, and you can book with the code any time before the departure, while seats last."),
    q("What kind of booking is it?", `An ordinary booking under our <a href="${BOOKING_TERMS}">booking terms</a>, with the usual deposit, balance and cancellation rules.`),
    q("Can I use another code with my rally code?", launchOn()
      ? "No. It&rsquo;s one code per booking, so you can&rsquo;t use your rally code and our launch code together. The rally discount doesn&rsquo;t combine with any club code or other offer either."
      : "No. It&rsquo;s one code per booking, so the rally discount doesn&rsquo;t combine with any club code or other offer."),
    q("I'm coming on my own. Can I share a room?", `A solo traveler has a private room and pays the single supplement, unless they choose to share. Tick the roommate box when you sign up and, once the group is on, we can introduce you to other solo travelers on your departure who asked too. We don't screen or vouch for anyone. The details are in section 5.2 of our <a href="${BOOKING_TERMS}#s5-2">booking terms</a>.`),
    ...(held ? [] : [q("I already signed up. How do I change my dates?", "Sign up again with the same email and tick your new dates. We'll update them. Once the rally has its departure, that's the only date on the page.")]),
  ].join("")}</div>`;
}


/** Code rallies (Mike, 18 Dec 2026): the public rally page. No sign-up form: the page shows the rally's one code, what it
 *  takes off per person right now, what the group is saving, and a Book button for the rally's one departure. Rally
 *  pages are noindex; the code and its dollars may be posted anywhere (Mike: "i'm OK with the organizers posting it
 *  publicly"). */
/** "Get weekly updates" on a code rally's page (Mike, 21 Dec 2026). Posts to /api/rally/updates. */
function updatesBox(o: Organizer) {
  return `<form class="gform updbox" id="updform" method="POST" action="/api/rally/updates" novalidate>
      <h3>Not ready to book?</h3>
      <p>Get ${esc(o.first)}&rsquo;s rally in your inbox every Tuesday: where the group discount stands, and a postcard from the road.</p>
      <input type="hidden" name="slug" value="${esc(o.slug)}">
      <input class="hp" type="text" name="bot-field" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="field"><label for="u-nm">First name</label><input id="u-nm" name="name" autocomplete="given-name" maxlength="60" required></div>
      <div class="field"><label for="u-em">Email</label><input id="u-em" name="email" type="email" autocomplete="email" maxlength="200" required></div>
      <div class="cf-turnstile" data-sitekey="${isLive() ? SITEKEY : TEST_SITEKEY}" data-size="flexible" data-error-callback="pdtUpdCheckFailed"></div>
      <button class="cta updbtn" type="submit">Get weekly updates</button>
      <p class="rmsg" id="updmsg" role="status" aria-live="polite"></p>
      <p class="gnote">Not a booking, and nothing to pay. Unsubscribe any time.</p>
    </form>
    <style>.updbox{margin-top:1.25rem;background:#fff;border:2px solid var(--blue);border-radius:18px;padding:1.1rem 1.25rem}.updbox h3{font-family:'Passion One','Arial Black',sans-serif;text-transform:none;letter-spacing:0;font-size:1.5rem;margin:0 0 .3rem}.updbox p{margin:0 0 .7rem}.updbtn{width:100%;justify-content:center;margin-top:.7rem;background:var(--blue);color:#fff;box-shadow:0 4px 0 #001f63}.updbtn:hover{box-shadow:0 6px 0 #001f63}@media(min-width:961px){.rally-layout .gform-card:has(.updbox){position:static}}</style>`;
}
const UPDATES_JS = `<script>
(function(){
  var f=document.getElementById('updform');if(!f)return;var msg=document.getElementById('updmsg'),b=f.querySelector('button[type=submit]');
  window.pdtUpdCheckFailed=function(){msg.textContent="The quick check didn't load. Please email hello@pickle.tours and we'll add you.";};
  f.addEventListener('submit',function(e){
    e.preventDefault();msg.textContent='';
    if(!f.checkValidity()){f.reportValidity();msg.textContent='Please add your first name and email.';return;}
    var fd=new FormData(f);
    if(!fd.get('cf-turnstile-response')){msg.textContent='One moment, please finish the quick check above the button.';return;}
    b.disabled=true;msg.textContent='Sending\\u2026';
    fetch(f.action,{method:'POST',body:fd,headers:{Accept:'application/json'}})
      .then(function(r){return r.json().catch(function(){return {ok:false};});})
      .then(function(d){
        if(d.ok){msg.textContent='You\\u2019re on the list. Look for us on Tuesday mornings.';f.elements.email.value='';
          try{(window.dataLayer=window.dataLayer||[]).push({event:'generate_lead',lead_source:'rally_updates'});}catch(_){}}
        else msg.textContent=d.error||"That didn't go through. Please email hello@pickle.tours instead.";
        if(window.turnstile)try{turnstile.reset(f.querySelector('.cf-turnstile'));}catch(_){}
      })
      .catch(function(){msg.textContent="That didn't go through. Please email hello@pickle.tours instead.";})
      .finally(function(){b.disabled=false;});
  });
})();
</script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>`;

function codeRallyPage(o: Organizer) {
  const name = esc(o.first), dep = rallyDeparture(o), rc = o.rally_code;
  const live = !!rc?.made_at, code = esc(rc?.code ?? "");
  const final = !!dep && pastBalance(dep);
  const note = o.message && !o.message_hidden
    ? `<div class="orgnote"><p class="who">A note from ${name}</p><q>${esc(o.message)}</q></div>` : "";
  const dirOf = (d: string) => (isWest(d) ? "westbound" : "eastbound");
  const q = (s: string, a: string) => `<details><summary>${s}</summary><p>${a}</p></details>`;
  const growth = final
    ? `That&rsquo;s the group&rsquo;s final discount.`
    : currentRate(o) >= RATE_CAP
    ? `That&rsquo;s the top discount, and it stays there.`
    : `Every guest who books with ${code} raises it by ${usd(RATE_STEP)} per person for everyone, up to ${usd(RATE_CAP)}.`;
  const codeCard = `<div class="bookgrp codecard" id="book-group">
    <p class="ckick">${name}&rsquo;s rally code</p>
    <p class="cbig">${code}</p>
    ${live
      ? `<p class="crate"><strong>${usd(currentRate(o))} off per person</strong> at checkout right now.</p>`
      : `<p class="crate">This code will work at checkout within a day. Check back soon.</p>`}
    <p class="gnote">${growth}</p>
    ${dep ? `<p class="when">${esc(depText(dep))}.</p>` : ""}
    ${dep ? `<p>${bookingPlatform() === "wetravel" ? wtButton(wetravelUrl(dep), `Book ${esc(depShort(dep))}`) : `<a class="cta cta-red" href="/#book">Book ${esc(depShort(dep))}</a>`}</p>
    <p class="gnote">Enter <strong>${code}</strong> in the discount code box at checkout.</p>` : ""}
    <div class="share-strip" data-share="card"><span class="share-lead">Pass it on:</span> ${shareButtons()}<p class="rmsg sh-msg" role="status" aria-live="polite"></p></div>
  </div>`;
  const savings = live
    ? `<p class="ratenote">${final ? "Final group discount" : "Group discount right now"}: <strong>${usd(currentRate(o))} per person</strong>, so the group is saving <strong>${usd(currentSavings(o))}</strong> in all${final ? "" : " so far"}.</p>` : "";
  const steps = `<ol class="gsteps">
      <li><strong>Book with ${code}.</strong> It takes the group&rsquo;s discount off per person at checkout on ${dep ? esc(depShort(dep)) : "the rally&rsquo;s departure"}. Each booking is an ordinary booking under our <a href="${BOOKING_TERMS}">booking terms</a>, made whenever you&rsquo;re ready, while seats last.</li>
      <li><strong>Every booking makes the discount bigger.</strong> ${name} earned the group its first ${usd(RATE_STEP)} off per person by starting the rally. Each guest who books with the code adds another ${usd(RATE_STEP)} off for everyone, up to ${usd(RATE_CAP)} per person.</li>
      <li><strong>Everyone gets the final discount.</strong> On the balance date, 75 days before departure${dep ? ` (${esc(balanceDateText(dep))})` : ""}, we count the bookings and take whatever more the group earned off each booking before the balance is due. Booking early never costs you.</li>
    </ol>`;
  const faq = `<div class="faq-group">${[
    q("How much is the discount?", `${usd(RATE_STEP)} off per person for ${name} starting the rally, plus ${usd(RATE_STEP)} for each guest who books with the code, up to ${usd(RATE_CAP)} per person. It&rsquo;s ${usd(currentRate(o))} per person right now.`),
    q("Should I wait for the discount to grow?", "No, go ahead and book. Everyone in the group gets the group&rsquo;s final discount before their balance is due, however early they booked."),
    q("Can I share the code?", `Yes, please. Anyone who books ${dep ? esc(depShort(dep)) : "the rally&rsquo;s departure"} with ${code} joins the group and adds to everyone&rsquo;s discount.`),
    q("Is there a minimum group size or a deadline?", "No. There&rsquo;s no minimum, and you can book with the code any time before the departure, while seats last."),
    q("Can I use another code with the rally code?", launchOn()
      ? "No. It&rsquo;s one code per booking, so the rally code and our launch code can&rsquo;t be used together. The rally discount doesn&rsquo;t combine with any club code or other offer either."
      : "No. It&rsquo;s one code per booking, so the rally discount doesn&rsquo;t combine with any club code or other offer."),
    q("I'm coming on my own. Can I share a room?", `A solo traveler has a private room and pays the single supplement, unless they choose to share. The details are in section 5.2 of our <a href="${BOOKING_TERMS}#s5-2">booking terms</a>. Call or text us and we&rsquo;ll talk it through.`),
  ].join("")}</div>`;
  const ownCta = `<p class="owncta">This date doesn&rsquo;t work for you? <a href="/groups#start" data-cta="rally-own">Start your own rally</a> on the date that suits you and your friends.</p>`;
  const body = `<header class="sub-hero">
  <div class="wrap hero-grid">
  <div class="hero-main">
    <span class="label">You&rsquo;re invited</span>
    <h1>Let&rsquo;s rally up on Route 66!</h1>
    <p class="lede">${name} is getting a group together for the Route 66 Pickleball Tour${dep ? ` on <strong>${esc(depShort(dep))}</strong>, ${esc(dirOf(dep))}` : " in 2027"}. Book with ${name}&rsquo;s rally code, and every booking makes the discount bigger for everyone.</p>
    ${note}${savings}
    <p><a class="cta" href="#book-group">Book with the code <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></p>
    <div class="share-strip" data-share="hero"><span class="share-lead">Know someone who&rsquo;d come? Pass it on:</span> ${shareButtons()}<p class="rmsg sh-msg" role="status" aria-live="polite"></p></div>
  </div>
  <aside class="pitch" aria-labelledby="pitch-h">
    <img class="pitch-photo" src="/assets/img/coach-boarding-800.webp" srcset="/assets/img/coach-boarding-400.webp 400w, /assets/img/coach-boarding-800.webp 800w" sizes="(max-width:960px) 90vw, 560px" width="800" height="800" alt="Two players with their paddles stepping aboard the motorcoach">
    <span class="pitch-kicker">New to the tour?</span>
    <h2 id="pitch-h">2,400 miles of Route 66, with a paddle in your bag.</h2>
    <p>A hosted motorcoach tour for a maximum of 32 pickleball players, Chicago to Santa Monica or the other way round. Ride the Mother Road by day and play pickleball with new friends along the way.</p>
    <ul>
      <li>11 days, 10 nights</li>
      <li>10 pickleball sessions, roughly 5 players per court, no paddle stacking</li>
      <li>3 tournaments</li>
      <li>7 days on the road in historic grand hotels</li>
      <li>4 days in paradise at posh resorts</li>
      <li>Breakfast and lunch included</li>
    </ul>
    <p class="pitch-small">Airfare and dinners are on you. <a href="/itinerary">See the day-by-day plan</a></p>
  </aside>
  </div>
</header>
<section class="guide">
  <div class="wrap rally-layout">
  <div class="gmain">
    <span class="script">Here&rsquo;s how the rally works</span>
    <h2>One code. A bigger discount with every booking.</h2>
    ${steps}
    <h2>Questions.</h2>
    ${faq}
    <h2>What the tour is.</h2>
    <p>Eleven days along Route 66 by motorcoach, Chicago to Santa Monica or the other way round. Every seat includes ten nights of hotels, ten pickleball sessions, three tournaments, and breakfast and lunch every day. Airfare and dinners are on you. The day-by-day plan is on the <a href="/itinerary">itinerary page</a>.</p>
    ${ownCta}
    <p class="gnote">Questions? Call or text <a href="tel:+18887743465">1-888-774-DINK</a>, or email <a href="mailto:hello@pickle.tours">hello@pickle.tours</a>.</p>
  </div>
  <div class="gform-card">
    ${codeCard}
    ${weeklyOn() ? updatesBox(o) : ""}
  </div>
  </div>
</section>
<style>.codecard{text-align:center}.codecard .ckick{font-weight:700;text-transform:uppercase;letter-spacing:.08em;margin:0}.codecard .cbig{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:2.6rem;letter-spacing:.06em;color:#D40000;margin:.2rem 0;word-break:break-all}.codecard .crate{font-size:1.15rem;margin:.2rem 0 .6rem}</style>`;
  const tail = `${shareScript(o)}${weeklyOn() ? UPDATES_JS : ""}
<script src="https://pickle.tours/attrib.js" defer></script>
${dep && bookingPlatform() === "wetravel" ? WT_EMBED_JS : ""}`;
  return page(`Let's rally up on Route 66! ${o.first}'s group`,
    `${o.first} is getting a group together for the Route 66 Pickleball Tour. Book with the rally code ${rc?.code ?? ""}: every booking makes the group discount bigger for everyone.`,
    body, { tail, url: rallyUrl(o), image: `${base()}${RALLY_IMG.link}` });
}

/** The public rally page: route66pickleballtour.com/rally/<slug>. */
export function rallyPage(o: Organizer, solos = 0, roommates = true) {
  if (isCodeRally(o)) return codeRallyPage(o);
  const name = esc(o.first);
  const rate = isRateRally(o);
  const held = rallyDeparture(o);
  const note = o.message && !o.message_hidden
    ? `<div class="orgnote"><p class="who">A note from ${name}</p><q>${esc(o.message)}</q></div>` : "";
  const booked = /^yes/i.test(o.booked ?? "");
  const picked = orgDates(o);
  const dirOf = (d: string) => (isWest(d) ? "westbound" : "eastbound");
  const pref = picked.length === 1
    ? `<p class="lede">${name} ${booked ? "is booked on" : "is hoping for"} <strong>${esc(depShort(picked[0]))}</strong>, ${esc(dirOf(picked[0]))}. ${booked ? `Tick it to travel with ${name}` : "Tick it if it works for you"}.</p>`
    : picked.length > 1
    ? `<p class="lede">${name} has picked ${picked.length} departures: ${picked.map((d) => `<strong>${esc(depShort(d))}</strong> (${esc(dirOf(d))})`).join(", ")}. Tick every one you could make. The group travels together on the first one ${rate ? "anyone books" : `that reaches ${GROUP_MIN}`}.</p>` : "";
  // Start-your-own link only when this rally offers 4 or fewer dates (Mike, 15 Dec 2026); otherwise the top-bar rally button is hidden here too.
  const offered = joinableDates(o).length;
  const ownCta = offered <= 4
    ? `<p class="owncta">${offered === 1 ? "This date doesn&rsquo;t work for you?" : "None of these dates work for you?"} <a href="/groups#start" data-cta="rally-own">Start your own rally</a> and pick the dates that suit you and your friends.</p>`
    : `<style>.pill.rally{display:none}</style>`;
  const openDeps = Object.keys(o.groups).filter((d) => DEP[d] && bookingOpen(o.groups[d], rate)).sort();
  const openNote = openDeps.length
    ? `<p class="opengrp">${openDeps.map((d) => (rate ? `${esc(depShort(d))} is on! Go ahead and book with your own code any time before the departure.` : o.groups[d].short ? `${esc(depShort(d))}: $500 off with the group code while seats last.` : `${esc(depShort(d))} is on! Book by ${esc(niceDate(o.groups[d].book_by!))}.`)).join(" ")} <a href="#book-group">How to book</a></p>` : "";
  // Rate rallies: the group discount, which this page may show in dollars (rally pages are noindex; Mike: "rally
  // discounts aren't public", so never on /groups or in share posts).
  const rateNote = !rate ? "" : held && pastBalance(held)
    ? `<p class="ratenote">Final group discount: <strong>${usd(currentRate(o))} per person</strong>, so the group is saving <strong>${usd(currentSavings(o))}</strong> in all.</p>`
    : `<p class="ratenote">The group is saving <strong>${usd(currentSavings(o))}</strong> in all so far: <strong>${usd(currentRate(o))} per person</strong>. ${currentRate(o) >= RATE_CAP ? `That's the top rate, and each guest who books adds ${usd(RATE_CAP)} more to the group's total.` : `Each guest who books adds ${usd(RATE_STEP)} off for everyone, up to ${usd(RATE_CAP)}.`} Everyone gets the group&rsquo;s final discount before their balance is due.</p>`;
  // Rate rallies with no departure yet: a Book button per date. The first date anyone books is the rally's departure.
  const bookDates = rate && !held ? `<div class="bookdate" id="book-date">
        <h3>Ready to book?</h3>
        <p>The first date anyone books becomes ${name}&rsquo;s one departure, and everyone who picked it gets their own code by email. Already signed up? Your email is all we need. New here? Fill in the form above first.</p>
        <ul class="bookdates">
${joinableDates(o).map((d) => `          <li><span>${esc(depShort(d))}, ${esc(DEP[d].dir.toLowerCase())}</span> <button type="button" class="shb bookbtn" data-book="${d}">Book this date</button></li>`).join("\n")}
        </ul>
      </div>` : "";
  const body = `<header class="sub-hero">
  <div class="wrap hero-grid">
  <div class="hero-main">
    <span class="label">You&rsquo;re invited</span>
    <h1>Let&rsquo;s rally up on Route 66!</h1>
    <p class="lede">${name} is getting a group together for the Route 66 Pickleball Tour in 2027. ${rate ? "Tell us which departures you could make. The group travels together on the first one anyone books." : "Tell us which departures you could make, and we&rsquo;ll find the one that works for the most of you."}</p>
    ${note}${pref}${rateNote}${openNote}
    <p><a class="cta" href="#rally">Count me in <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></p>
    <div class="share-strip" data-share="hero"><span class="share-lead">Know someone who&rsquo;d come? Pass it on:</span> ${shareButtons()}<p class="rmsg sh-msg" role="status" aria-live="polite"></p></div>
  </div>
  <aside class="pitch" aria-labelledby="pitch-h">
    <img class="pitch-photo" src="/assets/img/coach-boarding-800.webp" srcset="/assets/img/coach-boarding-400.webp 400w, /assets/img/coach-boarding-800.webp 800w" sizes="(max-width:960px) 90vw, 560px" width="800" height="800" alt="Two players with their paddles stepping aboard the motorcoach">
    <span class="pitch-kicker">New to the tour?</span>
    <h2 id="pitch-h">2,400 miles of Route 66, with a paddle in your bag.</h2>
    <p>A hosted motorcoach tour for a maximum of 32 pickleball players, Chicago to Santa Monica or the other way round. Ride the Mother Road by day and play pickleball with new friends along the way.</p>
    <ul>
      <li>11 days, 10 nights</li>
      <li>10 pickleball sessions, roughly 5 players per court, no paddle stacking</li>
      <li>3 tournaments</li>
      <li>7 days on the road in historic grand hotels</li>
      <li>4 days in paradise at posh resorts</li>
      <li>Breakfast and lunch included</li>
    </ul>
    <p class="pitch-small">Airfare and dinners are on you. <a href="/itinerary">See the day-by-day plan</a></p>
  </aside>
  </div>
</header>
<section class="guide">
  <div class="wrap rally-layout">
  <div class="gmain">
    <span class="script">Here&rsquo;s how the rally works</span>
    <h2>From maybe to on the road.</h2>
    ${rate ? rateSteps(name, held) : `<ol class="gsteps">
      <li><strong>Pick every departure you could make.</strong> Tick all the dates that work for you. It&rsquo;s not a booking, and it costs nothing. Know someone who&rsquo;d come? Pass the page on: everyone who signs up counts toward the ${GROUP_MIN}.</li>
      <li><strong>We count heads.</strong> When ${GROUP_MIN} guests have picked the same departure, ${name}&rsquo;s group is on for that date. Everyone gets a discounted group rate, and ${name} earns their seat when the group finalizes booking.</li>
      <li><strong>You have 3 business days to book.</strong> Everyone who picked that departure gets the group code by email. Book with the code to get the group price, and pay your deposit. Your deposit stays refundable while the group fills.</li>
      <li><strong>At ${GROUP_MIN} deposits, you&rsquo;re going.</strong> Once ${GROUP_MIN} guests have booked, the group is confirmed and deposits become non-refundable under our <a href="https://pickle.tours/booking-terms">booking terms</a>.</li>
    </ol>
    <p class="gnote">If the group doesn&rsquo;t reach ${GROUP_MIN} guest deposits within the 3 business days, anyone who booked has 3 days to tell us whether to keep their booking. Anyone who doesn&rsquo;t reply gets a full refund.</p>`}
    <h2>What the tour is.</h2>
    <p>Eleven days along Route 66 by motorcoach, Chicago to Santa Monica or the other way round. Every seat includes ten nights of hotels, ten pickleball sessions, three tournaments, and breakfast and lunch every day. Airfare and dinners are on you. The day-by-day plan is on the <a href="/itinerary">itinerary page</a>.</p>
    <p class="gnote">Questions? Call or text <a href="tel:+18887743465">1-888-774-DINK</a>, or email <a href="mailto:hello@pickle.tours">hello@pickle.tours</a>.</p>
  </div>
  <div class="gform-card" id="rally">
    ${openDeps.map((d, i) => bookPanel(o, d, i)).join("")}
    <h2>Count me in</h2>
    ${roommates && solos > 0 ? `<p class="rmcount"><strong>${solos} ${solos === 1 ? "person" : "people"}</strong> coming on their own ${solos === 1 ? "is" : "are"} open to a roommate. Coming solo too? Say so below.</p>` : ""}
    <form class="gform" id="rallyform" method="POST" action="/api/rally/join" novalidate>
      <input type="hidden" name="slug" value="${esc(o.slug)}">
      <input type="hidden" name="via" value="">
      <input class="hp" type="text" name="bot-field" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div>
        <div class="field"><label for="r-nm">Your name</label><input id="r-nm" name="name" autocomplete="name" maxlength="120" required></div>
        <div class="field"><label for="r-em">Email</label><input id="r-em" name="email" type="email" autocomplete="email" maxlength="200" required></div>
      </div>
      <div class="field"><label for="r-who">Who&rsquo;s coming</label>
        <select id="r-who" name="party" required><option value="">Choose one</option><option value="1">Just me</option><option value="2">Me and one more</option></select></div>
      ${roommates ? `<div class="rm" id="r-rm" hidden>
        <label class="dep"><input type="checkbox" name="roommate" value="yes"> I&rsquo;d like to see possible roommate matches for this tour.</label>
        <small>I understand that Pickle Dot Tours only introduces guests who ask, shares only my first name and departure, and doesn&rsquo;t screen, vet or vouch for anyone. Whether I share a room, and with whom, is my own choice and at my own risk. If I book, the roommate terms and release in the <a href="https://pickle.tours/booking-terms">Booking Terms</a> (Sections 5.2 and 15.3A) apply to me. Matching starts once the group is on and deposits open.</small>
      </div>` : ""}
      <fieldset>
        <legend>Departures I could make</legend>
        <div class="depcols">
${["Westbound", "Eastbound"].map((dir) => boxes(dir, joinableDates(o))).filter(Boolean).join("\n")}
        </div>
      </fieldset>
      ${ownCta}
      <label class="dep optin"><input type="checkbox" name="optin" value="yes" required aria-label="I agree that Pickle Dot Tours may email me about ${name}&rsquo;s group, and that ${name} will see my first name and the departures I tick"> I agree that Pickle Dot Tours may email me about ${name}&rsquo;s group, and that ${name} will see my first name and the departures I tick.</label>
      <div class="cf-turnstile" data-sitekey="${isLive() ? SITEKEY : TEST_SITEKEY}" data-size="flexible" data-error-callback="pdtRallyCheckFailed"></div>
      <button class="cta cta-red" type="submit">Count me in</button>
      ${rate ? "" : `<p class="gnote freeseat-form">${name} can earn a free seat on the tour when people join this group.</p>`}
      <input type="hidden" name="book" value="">
      <p class="rmsg" id="rmsg" role="status" aria-live="polite"></p>
      <p class="gnote">${rate ? (held ? "Tick the rally&rsquo;s date and we&rsquo;ll email you your own code to book with." : "When someone books one of your dates, we&rsquo;ll email you your own code.") : `When a departure you picked reaches ${GROUP_MIN}, we&rsquo;ll email you the group code.`} Already signed up? Use the same email to change your dates.</p>
      ${bookDates}
    </form>
    <div class="rshare" id="rshare" data-share="after" hidden>
      <h2>You&rsquo;re on the list!</h2>
      <p>Know someone who&rsquo;d come along? Share ${name}&rsquo;s rally page. ${rate ? "The more of you who book, the bigger the group discount for everyone, and signing up is no risk for them either." : `Everyone who signs up counts toward the ${GROUP_MIN}, and it&rsquo;s no risk for them either.`}</p>
      ${shareButtons()}
      <p class="rmsg sh-msg" role="status" aria-live="polite"></p>
    </div>
  </div>
  </div>
</section>
<section class="faq" id="faq">
  <div class="wrap">
    <span class="script">Before you tick a box</span>
    <h2>Rally FAQ</h2>
${rate ? rateFaq(o) : `<div class="faq-group"><details><summary>Does ticking a date commit me to anything?</summary><p>No. It isn't a booking, and it costs nothing. It only tells us which departures you could make.</p></details><details><summary>Can I tick more than one date?</summary><p>Yes, tick every one that works. The group travels together on one departure: the first date to reach 12.</p></details><details><summary>How much is the group discount?</summary><p>$500 off per person when you book with the group code.</p></details><details><summary>What happens when a date reaches 12?</summary><p>Everyone who picked it gets the group code by email and has 3 business days (Monday to Friday, not counting federal holidays) to book at the group price with a deposit. Your deposit stays refundable while the group fills. Once 12 guests have booked and paid deposits, the group is confirmed and deposits become non-refundable.</p></details><details><summary>What if the group doesn't reach 12?</summary><p>Anyone who booked has 3 days to tell us whether to keep their booking. If you don't reply, you get a full refund.</p></details><details><summary>Can I use another code with the group code?</summary><p>No. The group price doesn't combine with any promo code, club code or other offer. One code per booking.</p></details><details><summary>I'm coming on my own. Can I share a room?</summary><p>A solo traveler has a private room and pays the single supplement, unless they choose to share. Tick the roommate box when you sign up and, once the group is on, we can introduce you to other solo travelers on your departure who asked too. We don't screen or vouch for anyone. The details are in section 5.2 of our <a href="https://pickle.tours/booking-terms#s5-2">booking terms</a>.</p></details><details><summary>I already signed up. How do I change my dates?</summary><p>Sign up again with the same email and tick your new dates. We'll update them.</p></details></div>`}
  </div>
</section>
${OTR_SECTION}`;
  const tail = `<script>
(function(){
  var f=document.getElementById('rallyform'),msg=document.getElementById('rmsg'),btn=f.querySelector('button[type=submit]');
  try{var via=new URLSearchParams(location.search).get('via')||'';f.elements.via.value=via.slice(0,40);}catch(_){}
  var who=document.getElementById('r-who'),rm=document.getElementById('r-rm');
  function rmShow(){if(!rm)return;var solo=who.value==='1';rm.hidden=!solo;if(!solo)f.elements.roommate.checked=false;}
  who.addEventListener('change',rmShow);rmShow();
  window.pdtRallyCheckFailed=function(){msg.textContent="The quick check didn't load. Please email hello@pickle.tours or call 1-888-774-DINK instead.";};
  function go(book){
    msg.textContent='';f.elements.book.value=book||'';
    if(book){
      if(!f.elements.email.checkValidity()||!f.elements.email.value){f.elements.email.focus();msg.textContent='Please add the email you signed up with, then press Book again.';return;}
    }else{
      var ok=f.elements.optin.checked;f.elements.optin.required=false;var valid=f.checkValidity();f.elements.optin.required=true;
      if(!valid){f.reportValidity();msg.textContent='Please fill in your name, email and who\\u2019s coming.';return;}
      if(!f.querySelector('input[name=departures]:checked')){msg.textContent='Please tick at least one departure you could make.';return;}
      if(!ok){msg.textContent='Please tick the box agreeing that we may email you about the group.';return;}
    }
    var fd=new FormData(f);
    if(!fd.get('cf-turnstile-response')){msg.textContent='One moment, please finish the quick check above the button.';return;}
    var bs=f.querySelectorAll('button');Array.prototype.forEach.call(bs,function(b){b.disabled=true;});msg.textContent='Sending\\u2026';
    fetch(f.action,{method:'POST',body:fd,headers:{Accept:'application/json'}})
      .then(function(r){return r.json().catch(function(){return {ok:false};});})
      .then(function(d){
        if(d.ok&&book){
          msg.textContent=d.booked===book?(d.locked?'Thanks! This date is now the rally\u2019s departure. We\u2019ll email you your own code soon.':'This is the rally\u2019s departure. Check your email for your code.'):'That date is no longer open. Please reload the page.';
          var bd=document.getElementById('book-date');if(bd&&d.booked)bd.hidden=true;
          try{(window.dataLayer=window.dataLayer||[]).push({event:'generate_lead',lead_source:'group_rally_book'});}catch(_){}}
        else if(d.ok){msg.textContent=d.updated?'Your dates are updated. Check your email.':'You\\u2019re in. Check your email.';
          var b=document.getElementById('rshare');b.hidden=false;b.scrollIntoView({behavior:'smooth',block:'start'});
          try{(window.dataLayer=window.dataLayer||[]).push({event:'generate_lead',lead_source:'group_rally'});}catch(_){}}
        else{msg.textContent=d.error||"That didn't go through. Please email hello@pickle.tours instead.";if(d.signup&&f.elements.name)f.elements.name.focus();}
        if(window.turnstile)try{turnstile.reset(f.querySelector('.cf-turnstile'));}catch(_){}
      })
      .catch(function(){msg.textContent="That didn't go through. Please email hello@pickle.tours instead.";})
      .finally(function(){Array.prototype.forEach.call(bs,function(b){b.disabled=false;});f.elements.book.value='';});
  }
  f.addEventListener('submit',function(e){e.preventDefault();go('');});
  Array.prototype.forEach.call(f.querySelectorAll('[data-book]'),function(b){b.addEventListener('click',function(){
    var d=b.getAttribute('data-book'),box=f.querySelector('input[name=departures][value="'+d+'"]');if(box)box.checked=true;go(d);});});
})();
</script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
${shareScript(o)}
${CLUB_JS}
<script src="https://pickle.tours/attrib.js" defer></script>
${openDeps.length ? (bookingPlatform() === "wetravel" ? WT_EMBED_JS : taScript(openDeps)) : ""}`;
  return page(`Let's rally up on Route 66! ${o.first}'s group`, isRateRally(o)
    ? `${o.first} is getting a group together for the Route 66 Pickleball Tour in 2027. Sign up for the dates you could make, then book with your own code. The more who book, the bigger the group discount.`
    : `${o.first} is getting a group together for the Route 66 Pickleball Tour in 2027. Tick the dates you could make. It's not a booking and costs nothing.`, body, { tail, url: rallyUrl(o), image: `${base()}${RALLY_IMG.link}` });
}

const STATUS_TEXT: Record<string, string> = {
  forming: "Forming", waiting_code: "Reached 12: code on its way", on: "On: booking open", confirmed: "Confirmed", closed: "Closed",
};
const RATE_STATUS_TEXT: Record<string, string> = {
  forming: "Open", waiting_code: "Booked: codes on their way", on: "On: booking open", confirmed: "Confirmed", closed: "Closed",
};
const statusText = (o: Organizer, s: string) => (isRateRally(o) ? RATE_STATUS_TEXT : STATUS_TEXT)[s] ?? s;

/** The organizer's own page: counts per departure, links, the post. route66pickleballtour.com/rally/<slug>/me?k=<token> */
export function organizerPage(o: Organizer, t: Record<string, number>) {
  if (isCodeRally(o)) return codeOrganizerPage(o);
  const rate = isRateRally(o), held = rallyDeparture(o);
  const rows = DEPARTURES.filter((d) => (t[d.code] ?? 0) > 0 || o.groups[d.code])
    .sort((a, b) => (t[b.code] ?? 0) - (t[a.code] ?? 0))
    .map((d) => {
      const n = t[d.code] ?? 0, g = groupOf(o, d.code);
      if (rate) {
        const extra = d.code === held && g.status === "on" ? `<br><small>${g.deposits ?? 0} booking${(g.deposits ?? 0) === 1 ? "" : "s"} counted</small>` : held && d.code !== held ? "<br><small>Not the rally&rsquo;s date</small>" : "";
        return `<tr><td>${esc(depText(d.code))}</td><td><strong>${n}</strong></td><td>${esc(statusText(o, g.status))}${extra}</td></tr>`;
      }
      const extra = g.status === "on" && g.short ? "<br><small>$500 code out, seats first come, first served</small>" : g.status === "on" && g.book_by ? `<br><small>Book by ${esc(niceDate(g.book_by))}</small>` : "";
      return `<tr><td>${esc(depText(d.code))}</td><td><strong>${esc(countText(n))}</strong><div class="bar"><i style="width:${Math.min(100, Math.round((n / GROUP_MIN) * 100))}%"></i></div></td><td>${esc(STATUS_TEXT[g.status] ?? g.status)}${extra}</td></tr>`;
    }).join("");
  // Rate rallies: bookings counted and the group discount instead of "n of 12" bars.
  const rateBox = !rate ? "" : `<dl class="ainfo">
    <div><dt>Your rally&rsquo;s departure</dt><dd>${held ? esc(depText(held)) : "Not yet: the first of your dates that anyone books"}</dd></div>
    <div><dt>Guest bookings counted</dt><dd>${rateCount(o)}</dd></div>
    <div><dt>Group discount${held && pastBalance(held) ? " (final)" : " now"}</dt><dd><strong>${usd(currentRate(o))} per person</strong></dd></div>
    <div><dt>Group saving in all</dt><dd><strong>${usd(currentSavings(o))}</strong></dd></div>
    ${held ? `<div><dt>Balance date</dt><dd>${esc(balanceDateText(held))}</dd></div>` : ""}
  </dl>
  <p class="gnote">You earned the first ${usd(RATE_STEP)} per person by starting the rally. Each guest who books adds ${usd(RATE_STEP)} off for everyone, up to ${usd(RATE_CAP)} per person. Everyone on your rally&rsquo;s date gets their own code by email, worth the group&rsquo;s discount at the time, so tell your friends to go ahead and book. On the balance date, 75 days before departure, we count the bookings and take any difference off each guest&rsquo;s balance, yours included, before it&rsquo;s due.</p>
  ${o.my_code ? `<p class="gnote">Your own code is <strong>${esc(o.my_code.code)}</strong>, worth ${usd(o.my_code.amount)} off per person. It&rsquo;s in your email too.</p>` : /^yes/i.test(o.booked ?? "") ? `<p class="gnote">You&rsquo;ve already booked, so you don&rsquo;t need a code. We&rsquo;ll take the group&rsquo;s final discount off your balance before it&rsquo;s due.</p>` : ""}`;
  const body = `<header class="sub-hero"><div class="wrap">
  <span class="label">Your rally</span>
  <h1>${esc(o.first)}&rsquo;s group</h1>
  <p class="lede">This page is just for you. Keep its link to yourself. Your rally page, the one to share, is <a href="${esc(rallyUrl(o))}" style="color:#fff">${esc(rallyUrl(o).replace("https://", ""))}</a>.</p>
  <div class="share-strip" data-share="org"><span class="share-lead">Share your rally page:</span> ${shareButtons()}<p class="rmsg sh-msg" role="status" aria-live="polite"></p></div>
</div></header>
<section class="guide"><div class="wrap">
  <h2>Where your group stands.</h2>
  ${rateBox}
  ${rows ? `<table class="tally"><thead><tr><th>Departure</th><th>Signed up</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>`
    : "<p>No one has signed up yet. Share your rally page to get things going.</p>"}
  <p class="gnote">Each sign-up counts as one or two guests, as they told us. ${rate ? (held ? "Everyone who ticks your rally&rsquo;s date gets their own code by email right away." : "When someone books one of your dates, it becomes your rally&rsquo;s departure, and everyone who picked it gets their own code by email.") : `When ${GROUP_MIN} pick the same departure, we email them all your group code.`}</p>
  <h2>Your kit.</h2>
  <p><a class="btn" href="${esc(flyerUrl(o))}" target="_blank" rel="noopener">Open your printable flyer</a></p>
  <p>A ready-made post for Facebook, a club newsletter or a group chat:</p>
  <p class="postbox" id="post">${esc(postText(o))}</p>
  <p><button type="button" class="shb shb-copy" id="copypost">${ICON.copy}<span>Copy the post</span></button> <span class="rmsg" id="postmsg" role="status" aria-live="polite"></span></p>
  <h2>Share images.</h2>
  <p>Post one of these with the link to your rally page. On a phone, Share copies your post and link first, so you can paste them in. Instagram and Facebook leave out words that come with a picture, and Instagram only takes links in a story link sticker or your profile.</p>
  <div class="simgs" data-share="org-image">
${shareImages(o)}
  </div>
  <p class="rmsg sh-msg" id="imgmsg" role="status" aria-live="polite"></p>
  <p class="gnote">Want to change your note on the rally page? Email <a href="mailto:hello@pickle.tours">hello@pickle.tours</a> or call or text <a href="tel:+18887743465">1-888-774-DINK</a>.</p>
</div></section>`;
  const tail = `${shareScript(o)}<script>document.getElementById('copypost').addEventListener('click',function(){var t=document.getElementById('post').textContent,m=document.getElementById('postmsg');
if(navigator.clipboard){navigator.clipboard.writeText(t).then(function(){m.textContent='Post copied.';},function(){m.textContent='Select the post above and copy it.';});}else{m.textContent='Select the post above and copy it.';}});</script>`;
  return page(`${o.first}'s rally`, "Your rally page counts", body, { tail: tail + shareImagesScript(o), analytics: false });
}

/** Code rallies: the organizer's own page. Bookings counted, the code and its discount, the kit. */
function codeOrganizerPage(o: Organizer) {
  const held = rallyDeparture(o), rc = o.rally_code;
  const box = `<dl class="ainfo">
    <div><dt>Your rally&rsquo;s departure</dt><dd>${held ? esc(depText(held)) : "Not set"}</dd></div>
    <div><dt>Your rally code</dt><dd><strong>${esc(rc?.code ?? "")}</strong>${rc?.made_at ? "" : " (it will work at checkout within a day; we&rsquo;ll email you when it does)"}</dd></div>
    <div><dt>Guest bookings counted</dt><dd>${rateCount(o)}</dd></div>
    <div><dt>Group discount${held && pastBalance(held) ? " (final)" : " now"}</dt><dd><strong>${usd(currentRate(o))} per person</strong></dd></div>
    <div><dt>Group saving in all</dt><dd><strong>${usd(currentSavings(o))}</strong></dd></div>
    ${held ? `<div><dt>Balance date</dt><dd>${esc(balanceDateText(held))}</dd></div>` : ""}
  </dl>
  <p class="gnote">You earned the first ${usd(RATE_STEP)} per person by starting the rally. Each guest who books with your code adds ${usd(RATE_STEP)} off for everyone, up to ${usd(RATE_CAP)} per person, and we raise the code after each booking. On the balance date, 75 days before departure, we count the bookings and take any difference off each guest&rsquo;s balance, yours included, before it&rsquo;s due.</p>
  ${/^yes/i.test(o.booked ?? "") ? `<p class="gnote">You&rsquo;ve already booked, so you don&rsquo;t need the code yourself. We&rsquo;ll take the group&rsquo;s final discount off your balance before it&rsquo;s due.</p>` : ""}`;
  const body = `<header class="sub-hero"><div class="wrap">
  <span class="label">Your rally</span>
  <h1>${esc(o.first)}&rsquo;s group</h1>
  <p class="lede">This page is just for you. Keep its link to yourself. Your rally page, the one to share, is <a href="${esc(rallyUrl(o))}" style="color:#fff">${esc(rallyUrl(o).replace("https://", ""))}</a>. Your code <strong>${esc(rc?.code ?? "")}</strong> is yours to post anywhere.</p>
  <div class="share-strip" data-share="org"><span class="share-lead">Share your rally page:</span> ${shareButtons()}<p class="rmsg sh-msg" role="status" aria-live="polite"></p></div>
</div></header>
<section class="guide"><div class="wrap">
  <h2>Where your group stands.</h2>
  ${box}
  <h2>Your kit.</h2>
  <p><a class="btn" href="${esc(flyerUrl(o))}" target="_blank" rel="noopener">Open your printable flyer</a></p>
  <p>A ready-made post for Facebook, a club newsletter or a group chat:</p>
  <p class="postbox" id="post">${esc(postText(o))}</p>
  <p><button type="button" class="shb shb-copy" id="copypost">${ICON.copy}<span>Copy the post</span></button> <span class="rmsg" id="postmsg" role="status" aria-live="polite"></span></p>
  <h2>Share images.</h2>
  <p>Post one of these with the link to your rally page. On a phone, Share copies your post and link first, so you can paste them in. Instagram and Facebook leave out words that come with a picture, and Instagram only takes links in a story link sticker or your profile.</p>
  <div class="simgs" data-share="org-image">
${shareImages(o)}
  </div>
  <p class="rmsg sh-msg" id="imgmsg" role="status" aria-live="polite"></p>
  <p class="gnote">Want to change your note on the rally page? Email <a href="mailto:hello@pickle.tours">hello@pickle.tours</a> or call or text <a href="tel:+18887743465">1-888-774-DINK</a>.</p>
</div></section>`;
  const tail = `${shareScript(o)}<script>document.getElementById('copypost').addEventListener('click',function(){var t=document.getElementById('post').textContent,m=document.getElementById('postmsg');
if(navigator.clipboard){navigator.clipboard.writeText(t).then(function(){m.textContent='Post copied.';},function(){m.textContent='Select the post above and copy it.';});}else{m.textContent='Select the post above and copy it.';}});</script>`;
  return page(`${o.first}'s rally`, "Your rally page counts", body, { tail: tail + shareImagesScript(o), analytics: false });
}

const IMG_CARDS: { k: "feed" | "story" | "pin"; title: string; use: string }[] = [
  { k: "feed", title: "Feed post", use: "Facebook and Instagram posts." },
  { k: "story", title: "Story", use: "Instagram and Facebook stories, or a reel cover." },
  { k: "pin", title: "Pin", use: "Pinterest. The pin links straight to your rally page." },
];

/** The post that goes with a share image, with its own ?via= tag so we can see which image brought people in. */
const imagePost = (o: Organizer, k: string) => postText(o).replace(tagged(o, "post"), tagged(o, `img-${k}`));

function shareImages(o: Organizer) {
  return IMG_CARDS.map((c) => {
    const src = RALLY_IMG[c.k];
    const pin = c.k === "pin"
      ? `<a class="shb shb-pin" href="https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(tagged(o, "img-pinterest"))}&amp;media=${encodeURIComponent(base() + src)}&amp;description=${encodeURIComponent(isCodeRally(o) ? `Who's coming with me on the Route 66 Pickleball Tour? Book with my rally code ${o.rally_code?.code ?? ""}: every booking makes the group discount bigger.` : "Who's coming with me on the Route 66 Pickleball Tour? Tick the 2027 dates you could make on my rally page.")}" target="_blank" rel="noopener"><span>Pin it</span></a>`
      : "";
    return `    <div class="simg"><img src="${src}" alt="${esc(c.title)}: Who's coming with me? Route 66 Pickleball Tour" loading="lazy">
      <h3>${esc(c.title)}</h3><p>${esc(c.use)}</p>
      <div class="rshare-btns"><button type="button" class="shb shb-native" data-img="${c.k}">${ICON.native}<span>Share</span></button><a class="shb shb-copy" href="${src}" download="route66-whos-coming-${c.k}.jpg">${ICON.down}<span>Download</span></a>${pin}</div></div>`;
  }).join("\n");
}

/** Phones: copy the post (with the link) to the clipboard, then open the share menu with the picture.
 *  The pictures are fetched when the page opens so the share menu can open straight from the tap. */
function shareImagesScript(o: Organizer) {
  const data = JSON.stringify({
    img: RALLY_IMG, post: Object.fromEntries(IMG_CARDS.map((c) => [c.k, imagePost(o, c.k)])), url: Object.fromEntries(IMG_CARDS.map((c) => [c.k, tagged(o, `img-${c.k}`)])),
  });
  return `<script>
(function(){var D=${data.replace(/</g, "\\u003c")},F={},m=document.getElementById('imgmsg');
function say(t){if(m)m.textContent=t;}
if(!navigator.share)return;
Object.keys(D.post).forEach(function(k){fetch(D.img[k]).then(function(r){return r.blob();}).then(function(b){F[k]=new File([b],'route66-whos-coming-'+k+'.jpg',{type:'image/jpeg'});}).catch(function(){});});
Array.prototype.forEach.call(document.querySelectorAll('[data-img]'),function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-img'),t=D.post[k],f=F[k];
  if(navigator.clipboard)navigator.clipboard.writeText(t).catch(function(){});
  var d=(f&&navigator.canShare&&navigator.canShare({files:[f]}))?{files:[f],text:t}:{text:t,url:D.url[k]};
  navigator.share(d).then(function(){say('Your post and link are copied. Paste them into your caption, or into a link sticker on a story.');},function(e){if(!e||e.name!=='AbortError')say('Sharing is not available here. Use Download, then Copy the post.');});});});
})();
</script>`;
}

/** Printable flyer, one letter-size page. The QR code goes to the rally page tagged ?via=flyer. */
export function flyerPage(o: Organizer, qrSvg: string) {
  const note = o.message && !o.message_hidden ? `<p class="fnote">&ldquo;${esc(o.message)}&rdquo;<br><span>&mdash; ${esc(o.first)}</span></p>` : "";
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(o.first)}'s Route 66 rally flyer</title><meta name="robots" content="noindex,nofollow">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Passion+One:wght@700&family=Barlow+Condensed:wght@600;700&family=Atkinson+Hyperlegible+Next:wght@400;700&family=Yesteryear&display=swap" rel="stylesheet">
<style>
@page{size:letter;margin:0.5in}
*{box-sizing:border-box}body{margin:0;background:#ddd;font-family:'Atkinson Hyperlegible Next',Arial,sans-serif;color:#2E2925}
.sheet{width:7.5in;min-height:10in;margin:24px auto;background:#FEEFD0;border:3px solid #0135A4;border-radius:28px;padding:.45in .5in;text-align:center;display:flex;flex-direction:column;align-items:center;gap:.16in}
.logo{height:1.25in;width:auto}
.kicker{font-family:'Yesteryear',cursive;font-size:30px;margin:0}
h1{font-family:'Passion One','Arial Black',sans-serif;color:#D40000;font-size:54px;line-height:1;margin:0}
.lede{font-size:19px;max-width:6in;margin:0}
.fnote{font-size:18px;font-style:italic;max-width:5.8in;margin:0;background:#fff;border-radius:16px;padding:.14in .2in;border-left:6px solid #D40000}
.fnote span{font-style:normal;font-weight:700}
.qr{width:2.4in;height:2.4in;background:#fff;padding:.12in;border-radius:14px;border:3px solid #2E2925}
.qr svg{width:100%;height:100%;display:block}
.steps{font-size:17px;margin:0;text-align:left;max-width:6in}
.steps li{margin:.04in 0}
.url{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:22px;letter-spacing:.03em;color:#0135A4;margin:0}
.fine{font-size:12px;color:#6B5A48;margin:auto 0 0}
.bar{max-width:7.5in;margin:16px auto 0;text-align:center}
.bar button{font:700 18px 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.08em;background:#D40000;color:#fff;border:0;border-radius:999px;padding:12px 28px;cursor:pointer}
@media print{body{background:#fff}.bar{display:none}.sheet{margin:0;border-width:3px}}
</style></head><body>
<div class="bar"><button type="button" onclick="window.print()">Print or save as PDF</button></div>
<main class="sheet">
  <img class="logo" src="/assets/route66-pickleball-tour-logo.png" alt="Route 66 Pickleball Tour">
  <p class="kicker">You&rsquo;re invited</p>
  <h1>Let&rsquo;s rally up on Route&nbsp;66!</h1>
  <p class="lede">${esc(o.first)} is getting a group together for the Route 66 Pickleball Tour in 2027: eleven days by motorcoach between Chicago and Santa Monica, with pickleball all along the way.</p>
  ${note}
  <div class="qr" role="img" aria-label="QR code to ${esc(o.first)}'s rally page">${qrSvg}</div>
  <p class="url">${esc(rallyUrl(o).replace("https://", ""))}</p>
  ${isCodeRally(o) ? `<p class="url">Rally code: ${esc(o.rally_code?.code ?? "")}</p>` : ""}
  <ol class="steps">${isCodeRally(o) ? `
    <li>Scan the QR code to see ${esc(o.first)}&rsquo;s rally page${rallyDeparture(o) ? ` for ${esc(depText(rallyDeparture(o)))}` : ""}.</li>
    <li>Book with the rally code ${esc(o.rally_code?.code ?? "")} whenever you&rsquo;re ready.</li>
    <li>Every booking makes the group discount bigger, and everyone gets the final discount before their balance is due.</li>` : isRateRally(o) ? `
    <li>${rallyDeparture(o) ? `Scan the code and sign up for ${esc(depText(rallyDeparture(o)))}. It costs nothing.` : "Scan the code and sign up for the dates you could make. It costs nothing."}</li>
    <li>You get your own code by email. Book whenever you&rsquo;re ready.</li>
    <li>The more of us who book, the bigger the group discount. Everyone gets the final discount before their balance is due.</li>` : `
    <li>Scan the code and tick every departure you could make.</li>
    <li>It&rsquo;s not a booking: nothing to pay unless ${GROUP_MIN} of us pick the same dates.</li>
    <li>When ${GROUP_MIN} do, we all get the group code and 3 business days to book.</li>`}
  </ol>
  <p class="fine">Pickle Dot Tours &middot; Call or text 1-888-774-DINK &middot; hello@pickle.tours</p>
</main></body></html>`;
}

/** Plain page for messages: not found, signed out, done. */
export function messagePage(title: string, text: string, status = 200) {
  const body = `<header class="sub-hero"><div class="wrap"><h1>${esc(title)}</h1><p class="lede">${text}</p></div></header>`;
  return new Response(page(title, title, body, { analytics: false }), {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function htmlResponse(body: string, status = 200, extra: Record<string, string> = {}) {
  return new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...extra } });
}

// ---------- admin ----------

export function adminSignInPage(sent = false) {
  const body = `<header class="sub-hero"><div class="wrap"><span class="label">Team only</span><h1>Rally admin</h1>
${sent ? `<p class="lede">If that email is on the team list, a sign-in link is on its way. It works once, for 15 minutes.</p>`
    : `<p class="lede">Enter your email and we&rsquo;ll send you a sign-in link.</p>`}
</div></header>
<section class="guide"><div class="wrap">
<form class="gform" method="POST" action="/rally-admin/link" style="max-width:28rem">
  <div class="field"><label for="a-em">Email</label><input id="a-em" name="email" type="email" autocomplete="email" required></div>
  <button class="cta cta-red" type="submit">Send me a link</button>
</form></div></section>`;
  return page("Rally admin", "Rally admin", body, { analytics: false });
}

export interface AdminRow { o: Organizer; joins: Join[]; t: Record<string, number> }

/** Daily seat check, run by hand (Mike, 17 Dec 2026). On the live site it only reports, with WeTravel's real seats.
 *  On a test copy you type the seats, and it acts for real there (its emails land in the test outbox). */
function seatCheckForm(csrf: string): string {
  const test = !isLive();
  return `<article style="background:#fff;border-radius:16px;padding:1rem 1.2rem;margin:1rem 0">
<h3 style="margin:0 0 .4rem">Seat check</h3>
<p style="margin:0 0 .5rem;font-size:.95rem">Every morning, a rally still short of ${GROUP_MIN} whose departure is down to fewer than 13 seats gets its $500 code anyway, in the &ldquo;didn&rsquo;t reach ${GROUP_MIN}&rdquo; wording. ${test ? "This is a test copy: type seats left (for example R662703=10) and the check acts here, with every email going to the test outbox." : "Here it only shows what it would do today. Nothing changes and nobody is emailed."}</p>
<form method="POST" action="/rally-admin/seats"><input type="hidden" name="csrf" value="${csrf}">${test ? `<label>Seats left <input name="seats" placeholder="R662703=10, R662705=4" style="width:18rem"></label> ` : ""}<button class="btn" type="submit">${test ? "Run the seat check here" : "Show what it would do"}</button></form></article>`;
}

/** Rate rallies: the "Next step" cell on the admin page. Free seats, Mark confirmed and Close don't apply to them.
 *  Each guest on the rally's date has their own code (Mike, 18 Dec 2026), listed here with what to settle by hand. */
/** Code rallies in /rally-admin: the code and what WeTravel takes off, the count, Code is live, the balance date. */
function codeAdminAct(o: Organizer, dep: string, g: GroupState, hidden: string): string {
  if (g.status !== "on") return g.status === "forming" ? "" : esc(statusText(o, g.status)) + ".";
  const n = g.deposits ?? 0, rate = g.final_rate ?? groupRate(n), rc = o.rally_code, past = balanceReached(dep);
  let s = `<p style="margin:0 0 .4rem">Rally code <strong>${esc(rc?.code ?? "")}</strong>: ${rc?.made_at ? `live in WeTravel at ${usd(rc.amount)} per person` : "not live in WeTravel yet"}${rc?.wanted !== undefined ? `. <strong>Waiting to be ${rc.made_at ? "changed" : "made"} at ${usd(rc.wanted)} per person</strong> (the team was emailed ${rc.asked_at ? esc(niceDate(rc.asked_at)) : ""})` : ""}.</p>
<p style="margin:0 0 .4rem">Guest bookings counted: <strong>${n}</strong>. Group discount: <strong>${usd(rate)} per person</strong>. Balance date: ${esc(balanceDateText(dep))}.</p>
<p style="margin:0 0 .4rem"><small>${g.auto_at ? `WeTravel count ${esc(niceDate(g.auto_at))}: ${g.auto_count ?? 0} guest${g.auto_count === 1 ? "" : "s"} on ${(g.auto_orders ?? []).length} booking${(g.auto_orders ?? []).length === 1 ? "" : "s"} made with the code${(g.auto_orders ?? []).some((x) => x.organizer) ? " (the organizer&rsquo;s own booking counts only the people with them)" : ""}.${(g.auto_count ?? 0) < n ? " That is lower than the count above, which was kept: check for a cancellation." : ""}` : "Not counted from WeTravel yet. The count updates by itself within about 5 minutes of each booking made with the code, once automatic codes are on."}</small></p>`;
  if (rc?.wanted !== undefined) {
    s += `<form method="POST" action="/rally-admin/act" style="margin-top:.4rem">${hidden}<input type="hidden" name="action" value="code_live"><button class="btn" type="submit">Code is live at ${usd(rc.wanted)}</button> <small>First ${rc.made_at ? `delete ${esc(rc.code)} on this departure&rsquo;s WeTravel trip and add it again` : `add ${esc(rc.code)} to this departure&rsquo;s WeTravel trip`} at ${usd(rc.wanted)} per person off, no use limit, and publish the trip.${rc.made_at ? "" : " This emails the organizer that the code works."}</small></form>`;
  }
  if (!g.trued_up_at) {
    s += `<form method="POST" action="/rally-admin/act" style="margin-top:.4rem">${hidden}<input type="hidden" name="action" value="save_count"><label>Guests who booked with the code <input name="deposits" type="number" min="0" max="99" value="${n}" style="width:5rem"></label> <button class="btn" type="submit">Save count</button>
<br><small>Every guest who booked this departure with ${esc(rc?.code ?? "the code")}${past ? " by today" : ""}, not counting the organizer. A couple counts as 2. Each one adds ${usd(RATE_STEP)} per person, up to ${usd(RATE_CAP)}. Saving changes the code in WeTravel to the new discount${rateCodesOn() ? "" : " (by hand: automatic codes are off, so the team gets an email)"}.</small></form>`;
    s += past
      ? `<p style="margin:.5rem 0 .4rem"><strong>Balance date: final group discount ${usd(rate)} per person.</strong> Today, before balances are taken, find every booking on this departure made with ${esc(rc?.code ?? "the code")} in WeTravel, and add a custom discount for the difference between ${usd(rate)} and what the code took off, per person.${o.booked === "Yes" ? ` ${esc(o.name)} booked before the rally: take ${usd(rate)} per person off their balance${rate + LAUNCH_OFF > RATE_CAP ? `, or ${usd(RATE_CAP - LAUNCH_OFF)} if they booked with the ${usd(LAUNCH_OFF)} launch code` : ""}.` : ""}</p>
<form method="POST" action="/rally-admin/act">${hidden}<input type="hidden" name="action" value="trued_up"><button class="btn" type="submit">Mark done</button></form>`
      : "";
  } else {
    s += `<p style="margin:.4rem 0 0">Balance-date steps marked done ${esc(niceDate(g.trued_up_at))}. Final discount ${usd(rate)} per person, and the code carries it.</p>`;
  }
  return s;
}

function rateAdminAct(o: Organizer, dep: string, g: GroupState, hidden: string, joins: Join[]): string {
  const n = g.deposits ?? 0;
  const codes = [
    ...(o.my_code?.dep === dep ? [{ name: `${o.name} (organizer)`, pc: o.my_code }] : []),
    ...joins.filter((j) => j.my_code?.dep === dep).map((j) => ({ name: j.name, pc: j.my_code! })),
  ];
  const missing = joins.filter((j) => j.departures.includes(dep) && !j.my_code).length + (!o.my_code && o.booked !== "Yes" ? 1 : 0);
  const unsent = codes.filter((c) => !c.pc.sent_at);
  const release = n === 0 && (g.status === "waiting_code" || g.status === "on")
    ? `<form method="POST" action="/rally-admin/act" style="margin-top:.4rem" onsubmit="return confirm('Release this departure so the rally can pick a date again? No email is sent.')">${hidden}<input type="hidden" name="action" value="release"><button class="btn" type="submit" style="background:#888">Release departure</button> <small>Sets the rally back to picking a date and clears everyone&rsquo;s code. No one is emailed. Delete the codes in WeTravel by hand.</small></form>`
    : "";
  const issue = (label: string) => `<form method="POST" action="/rally-admin/act" style="margin-top:.4rem">${hidden}<input type="hidden" name="action" value="issue_codes"><button class="btn" type="submit">${label}</button> <small>Makes a code at the current discount for each person on this date who has none. ${rateCodesOn() ? "Automatic codes are on, so each goes out on its own." : "Automatic codes are off (RALLY_RATE_CODES), so the team gets a list to make in WeTravel."}</small></form>`;
  if (g.status === "waiting_code") {
    return `<p style="margin:0 0 .4rem">Booked${g.reached_at ? ` ${esc(niceDate(g.reached_at))}` : ""}${g.locked_by ? ` by ${esc(g.locked_by)}` : ""}, from before personal codes. Nobody has a code yet.</p>${issue("Give everyone their code")}${release}`;
  }
  if (g.status === "on") {
    const rate = g.final_rate ?? groupRate(n), past = balanceReached(dep);
    let s = `<p style="margin:0 0 .4rem">On since ${g.on_at ? esc(niceDate(g.on_at)) : "?"}. Books until the departure.${g.code ? ` Older group code <strong>${esc(g.code)}</strong> is also out.` : ""}</p>
<p style="margin:0 0 .4rem">Guest bookings counted: <strong>${n}</strong>. Group discount: <strong>${usd(rate)} per person</strong>. Balance date: ${esc(balanceDateText(dep))}.</p>`;
    if (codes.length) {
      s += `<details${unsent.length ? " open" : ""}><summary>${codes.length} personal code${codes.length === 1 ? "" : "s"}${unsent.length ? `, ${unsent.length} not sent yet` : ""}</summary><ul style="margin:.3rem 0">${codes.map((c) =>
        `<li><strong>${esc(c.pc.code)}</strong>: ${usd(c.pc.amount)} per person, use limit ${c.pc.uses}, ${esc(c.name)}. ${c.pc.sent_at ? `Sent ${esc(niceDate(c.pc.sent_at))}.` : "Not sent: make it in WeTravel first."}</li>`).join("")}</ul></details>`;
    }
    if (unsent.length) {
      s += `<form method="POST" action="/rally-admin/act" style="margin-top:.4rem">${hidden}<input type="hidden" name="action" value="codes_made"><button class="btn" type="submit">Codes made, send them</button> <small>First make each unsent code above in WeTravel, on this departure&rsquo;s trip, for its amount and use limit. This emails each person their code.</small></form>`;
    }
    if (missing) s += issue(`Give ${missing} more ${missing === 1 ? "person" : "people"} a code`);
    if (!g.trued_up_at) {
      s += `<form method="POST" action="/rally-admin/act" style="margin-top:.4rem">${hidden}<input type="hidden" name="action" value="save_count"><label>Guests who booked <input name="deposits" type="number" min="0" max="99" value="${n}" style="width:5rem"></label> <button class="btn" type="submit">Save count</button>
<br><small>Every guest on this rally who booked this departure${past ? " by today" : ""}, not counting the organizer. A couple counts as 2. Each one adds ${usd(RATE_STEP)} per person, up to ${usd(RATE_CAP)}. New codes take the new discount.</small></form>`;
    }
    if (!g.trued_up_at) {
      // A code's final worth is the final group discount. Rally codes never combine with the launch code or another offer.
      const owed = codes.filter((c) => rate > c.pc.amount).map((c) => `<li>${esc(c.name)} (code ${esc(c.pc.code)}): take ${usd(rate - c.pc.amount)} per person off the balance, if they booked with the code.</li>`);
      if (o.booked === "Yes" && !o.my_code) owed.unshift(`<li>${esc(o.name)} (organizer, booked before the rally): take ${usd(rate)} per person off the balance${rate + LAUNCH_OFF > RATE_CAP ? `, or ${usd(RATE_CAP - LAUNCH_OFF)} if they booked with the ${usd(LAUNCH_OFF)} launch code (they keep both, up to ${usd(RATE_CAP)} per person in all)` : `. If they booked with the launch code, they keep that too`}.</li>`);
      s += past
        ? `<p style="margin:.5rem 0 .4rem"><strong>Balance date: final group discount ${usd(rate)} per person.</strong> ${owed.length
          ? "Today, before balances are taken, add a custom discount in WeTravel to each of these bookings:"
          : "Every code already carries the final discount, so no booking needs a custom discount."}</p>${owed.length ? `<ul style="margin:.3rem 0">${owed.join("")}</ul>` : ""}
<form method="POST" action="/rally-admin/act">${hidden}<input type="hidden" name="action" value="trued_up"><button class="btn" type="submit">Mark done</button></form>`
        : owed.length ? `<details style="margin-top:.4rem"><summary>At today&rsquo;s count, what each booking would get off its balance</summary><ul style="margin:.3rem 0">${owed.join("")}</ul><small>Nothing to do yet. On the balance date, ${esc(balanceDateText(dep))}, this list is final.</small></details>` : "";
    } else if (g.trued_up_at) {
      s += `<p style="margin:.4rem 0 0">Balance-date steps marked done ${esc(niceDate(g.trued_up_at))}. Final discount ${usd(rate)} per person, and new codes carry it.</p>`;
    }
    return s + release;
  }
  if (g.status === "forming") return "";
  return esc(statusText(o, g.status)) + ".";
}

export function adminPage(rows: AdminRow[], csrf: string, seatsUsed: Record<string, number>, flash = "", who = "") {
  const blocks = rows.map(({ o, joins, t }) => {
    const deps = DEPARTURES.filter((d) => (t[d.code] ?? 0) > 0 || o.groups[d.code]).sort((a, b) => (t[b.code] ?? 0) - (t[a.code] ?? 0));
    const depRows = deps.map((d) => {
      const n = t[d.code] ?? 0, g = groupOf(o, d.code);
      const hidden = `<input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="org" value="${o.token}"><input type="hidden" name="dep" value="${d.code}">`;
      let act = "";
      if (isCodeRally(o)) act = codeAdminAct(o, d.code, g, hidden);
      else if (isRateRally(o)) act = rateAdminAct(o, d.code, g, hidden, joins);
      else if (g.status === "waiting_code" || (g.status === "forming" && n >= GROUP_MIN)) {
        act = `Waiting for the group code${g.reached_at ? ` since ${esc(niceDate(g.reached_at))}` : ""}. It goes out on its own, usually within 10 minutes. If it hasn't after an hour, see column E of the Group Organizers tab in the R66-2027 Guests sheet.`;
      } else if (g.status === "on") {
        const seats = seatsUsed[d.code] ?? 0;
        act = g.short ? `<p style="margin:0 0 .4rem">$500 code <strong>${esc(g.code ?? "")}</strong> sent ${g.on_at ? esc(niceDate(g.on_at)) : ""} by the seat check (${g.short_seats ?? "?"} seats were left, so the rally couldn't reach ${GROUP_MIN}). Books while seats remain, until the departure.</p>` : `<p style="margin:0 0 .4rem">Code <strong>${esc(g.code ?? "")}</strong> sent ${g.on_at ? esc(niceDate(g.on_at)) : ""}. Book by ${g.book_by ? esc(niceDate(g.book_by)) : "?"}.</p>`;
        act += `
<form method="POST" action="/rally-admin/act">${hidden}<input type="hidden" name="action" value="confirm">
<label>Deposits <input name="deposits" type="number" min="0" max="99" value="${g.deposits ?? ""}" style="width:5rem"></label>
<label>Free seats to award <select name="seats">${[0, 1, 2].map((k) => `<option value="${k}"${k === (seats >= 2 ? 0 : 1) ? " selected" : ""}>${k}</option>`).join("")}</select></label>
<small>(${seats} of 2 used on this departure. One seat at ${GROUP_MIN} deposits, two at 24.)</small> <button class="btn" type="submit">Mark confirmed</button></form>
<form method="POST" action="/rally-admin/act" style="margin-top:.4rem">${hidden}<input type="hidden" name="action" value="close"><label style="font-size:.9rem"><input type="checkbox" name="notify" value="yes" checked> Email ${esc(o.first)} and everyone who got the code (deposits refunded by hand)</label> <button class="btn" type="submit" style="background:#888">Close without confirming</button></form>`;
      } else if (g.status === "confirmed") {
        act = `Confirmed ${g.confirmed_at ? esc(niceDate(g.confirmed_at)) : ""}, ${g.deposits ?? "?"} deposits, ${g.seats_awarded ?? 0} free seat(s).`;
      } else if (g.status === "closed") act = "Closed.";
      return `<tr><td>${esc(depText(d.code))}<br><small>${d.code}</small></td><td><strong>${n}</strong></td><td>${esc(statusText(o, g.status))}${g.guests_told_confirmed != null ? `<br><small>${g.guests_told_confirmed} guests told</small>` : ""}</td><td>${act}</td></tr>`;
    }).join("");
    const people = joins.map((j) => `<li>${esc(j.name)} &lt;${esc(j.email)}&gt;, party of ${j.party}${j.roommate ? ", open to a roommate" : ""}: ${j.departures.join(", ")}${j.via ? ` <small>via ${esc(j.via)}</small>` : ""}</li>`).join("");
    const msgToggle = o.message ? `<form method="POST" action="/rally-admin/act" style="display:inline"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="org" value="${o.token}"><input type="hidden" name="action" value="${o.message_hidden ? "show_msg" : "hide_msg"}"><button type="submit" class="btn" style="padding:.3rem .8rem;font-size:.85rem">${o.message_hidden ? "Show note" : "Hide note"}</button></form>` : "";
    return `<article style="background:#fff;border-radius:16px;padding:1rem 1.2rem;margin:1rem 0">
<h3 style="margin:0 0 .5rem">${esc(o.name)} <small style="font-weight:400">${isCodeRally(o) ? `one-code rally ${esc(o.rally_code?.code ?? "")}: ${usd(currentRate(o))} per person now` : isRateRally(o) ? `rate rally: ${usd(currentRate(o))} per person now` : "12-guest rally"}</small></h3>
<dl class="ainfo">
<div><dt>Email</dt><dd><a href="mailto:${esc(o.email)}">${esc(o.email)}</a></dd></div>
<div><dt>Phone</dt><dd>${o.phone ? `<a href="tel:${esc(o.phone.replace(/[^0-9+]/g, ""))}">${esc(o.phone)}</a>` : "Not given"}</dd></div>
<div><dt>Started</dt><dd>${esc(niceDate(o.created_at))}</dd></div>
<div><dt>Rally page</dt><dd><a href="${esc(rallyUrl(o))}" target="_blank" rel="noopener">${esc(rallyUrl(o).replace("https://", ""))}</a></dd></div>
<div><dt>Flyer</dt><dd><a href="${esc(flyerUrl(o))}" target="_blank" rel="noopener">Open flyer</a></dd></div>
<div><dt>Organizer's dates</dt><dd>${orgDates(o).length ? orgDates(o).map((d) => `${esc(depText(d))} <small>${esc(d)}</small>`).join("<br>") : "Friends decide"}</dd></div>
<div><dt>Own seat booked</dt><dd>${esc(o.booked || "Not given")}</dd></div>
<div><dt>Expects</dt><dd>${esc(o.size || "Not sure yet")}</dd></div>
</dl>
${o.message ? `<p style="margin:.3rem 0"><em>${o.message_hidden ? "(hidden) " : ""}&ldquo;${esc(o.message)}&rdquo;</em> ${msgToggle}</p>` : ""}
${depRows ? `<table class="tally"><thead><tr><th>Departure</th><th>Guests</th><th>Status</th><th>Next step</th></tr></thead><tbody>${depRows}</tbody></table>` : "<p>No sign-ups yet.</p>"}
${people ? `<details><summary>${joins.length} sign-up${joins.length === 1 ? "" : "s"}</summary><ul>${people}</ul></details>` : ""}
<form method="POST" action="/rally-admin/act" style="margin-top:.6rem" onsubmit="return confirm('Delete this rally and all its sign-ups? This cannot be undone.')"><input type="hidden" name="csrf" value="${csrf}"><input type="hidden" name="org" value="${o.token}"><input type="hidden" name="action" value="delete"><button type="submit" class="btn" style="padding:.3rem .8rem;font-size:.85rem;background:#9b2c2c">Delete rally</button></form>
</article>`;
  }).join("");
  const body = `<header class="sub-hero"><div class="wrap"><span class="label">Team only</span><h1>Rally admin</h1>
<p class="lede">${rows.length} organizer${rows.length === 1 ? "" : "s"}. Each rally&rsquo;s group code is made on the Group Organizers sheet when the rally starts. When a departure reaches ${GROUP_MIN}, the code goes out on its own to everyone who picked it, with 10 days to book. Rate rallies (started from 11 pm Central on 17 Dec 2026) work differently: the rally&rsquo;s one departure is the organizer&rsquo;s single date or the first date anyone books, everyone on it gets their own code worth the discount at the time, and the discount grows by ${usd(RATE_STEP)} per guest who books, up to ${usd(RATE_CAP)}. You count bookings here, and settle the difference by hand on the balance date.</p>
${flash ? `<p class="lede" style="background:#E7FB20;color:#04421D;padding:.5rem .9rem;border-radius:10px;display:inline-block">${esc(flash)}</p>` : ""}
<p style="font-size:.9rem">Signed in as ${esc(who)}. <a style="color:#fff" href="/rally-admin/out">Sign out</a></p>
</div></header>
<section class="guide"><div class="wrap">${seatCheckForm(csrf)}${blocks || "<p>No organizers yet.</p>"}</div></section>`;
  return page("Rally admin", "Rally admin", body, { analytics: false });
}

// ---------- test outbox (test copies only) ----------

/** Every email a test copy would have sent, newest first, each shown as it would arrive. */
export function outboxPage(mails: OutboxMail[]) {
  const when = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const items = mails.map((m, i) => `<details class="ob"${i === 0 ? " open" : ""}><summary><span class="obw">${esc(when(m.at))}</span> <strong>${esc(m.subject)}</strong><br><small>To ${esc(m.to)}</small></summary>
<iframe sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc="${esc('<base target="_blank">' + m.html)}" loading="lazy" title="${esc(m.subject)}"></iframe></details>`).join("\n");
  const body = `<header class="sub-hero"><div class="wrap">
  <span class="label">Test copy only</span>
  <h1>Test emails</h1>
  <p class="lede">Every email this test copy would have sent, newest first. Links in them open the test copy. Nothing was sent to anyone.</p>
</div></header>
<section class="guide"><div class="wrap">
<style>.ob{border:1px solid #e3dccf;border-radius:10px;margin:0 0 .75rem;background:#fff}.ob summary{cursor:pointer;padding:.75rem 1rem;line-height:1.4}.obw{color:#6b625b;font-size:.85rem}.ob iframe{display:block;width:100%;height:720px;border:0;border-top:1px solid #e3dccf}</style>
${items || "<p>No test emails yet. Start a rally on the Groups page to see the first one.</p>"}
<p><a class="btn" href="/rally-outbox">Refresh</a> <a class="btn" href="/rally-outbox?weekly=1">Send this week&rsquo;s rally updates</a></p>
</div></section>`;
  return page("Test emails", "Test emails", body, { analytics: false });
}
