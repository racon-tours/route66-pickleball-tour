/** Pages and emails for the Coaches program (lib/coach.mts), in the Route 66 site's own look. No tour prices anywhere.
 *  Never put "ten sessions" beside coaching (Mike, 21 Dec 2026), and it's always a "motorcoach", "tour" or "departure". */
import { esc, depText, depShort, depRoute, isWest, wetravelUrl, type Mail } from "./rally.mts";
import { page, wtButton, WT_EMBED_JS } from "./rally-pages.mts";
import { OTR_SECTION } from "./site-shell.mts";
import { layout } from "./rally-emails.mts";
import {
  type Coach, TIERS, OFF_PP, FEE_PP, TERMS_URL, tierOf, nextTier, isFeatured, feeSeats, freeSeats, courtsOf, texts, partnerLine,
  possessive, coachUrl, coachKitUrl, coachSignUrl, packetUrl, isOn, coachName, meets, promoLine,
} from "./coach.mts";

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Passion+One:wght@700&family=Barlow+Condensed:wght@600;700;800&family=Atkinson+Hyperlegible+Next:wght@400;700&display=swap" rel="stylesheet">`;
const CONTACT = `Call or text <a href="tel:+18887743465">1-888-774-DINK</a>, or email <a href="mailto:hello@pickle.tours">hello@pickle.tours</a>.`;
const photoUrl = (c: Coach, k = "") => `/coach/${c.slug}/photo${k}`;
const face = (c: Coach, cls: string, k: string) => (c.photo
  ? `<img class="${cls}" src="${photoUrl(c, k)}" alt="${esc(c.name)}">`
  : `<img class="${cls} nophoto" src="/assets/route66-pickleball-tour-logo.png" alt="">`);

/** The Tuesday Zoom session, same words as the home page (index.html #info-session). The widget lists the next dates. */
const INFO_SECTION = `<section class="live" id="info-session"><div class="wrap">
  <div><span class="script">Every Tuesday, live</span><h2>Ask us anything.</h2>
    <p>Join us for a free 45-minute info session on Zoom. We walk the route day by day, cover what's included, pricing and how to reserve, and answer every question you bring. Bring a friend.</p></div>
  <div class="widget-slot" data-pdt-webinar="info-session"><noscript><p><a class="btn" href="/info-session">Join a Tuesday info session</a></p></noscript></div>
</div></section>`;

const CSS2 = `<style>
.cface{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:18px;margin:0 0 1.1rem}.cface.nophoto{object-fit:contain;padding:12%;background:#FEEFD0}
.codecard{text-align:center}.codecard .ckick{font-weight:700;margin:0}.codecard .cbig{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:clamp(1.7rem,2.4vw,2.3rem);letter-spacing:.03em;color:#D40000;margin:.2rem 0;overflow-wrap:anywhere}.codecard .crate{font-size:1.15rem;margin:.2rem 0 .6rem}
.csteps{list-style:none;margin:1.2rem 0 1.6rem;padding:0}.csteps li{display:grid;grid-template-columns:4.2rem 1fr;gap:1rem;align-items:center;padding:.7rem 0;border-top:1px solid rgba(46,41,37,.16)}.csteps li:last-child{border-bottom:1px solid rgba(46,41,37,.16)}
.csteps b{font-family:'Passion One','Arial Black',sans-serif;font-size:2.3rem;line-height:1;color:var(--blue);text-align:center}.csteps .got b{color:var(--red)}.csteps span{display:block}.csteps .st{font-weight:700;color:var(--red)}
.meter{height:14px;border-radius:7px;background:rgba(1,53,164,.15);overflow:hidden;margin:.6rem 0}.meter i{display:block;height:100%;background:var(--red)}
.otr-band{padding-top:clamp(48px,6vw,96px)}
.cpitch h2:not(:first-child){margin-top:2.2rem}.cpitch h3{margin:1.4rem 0 .35rem}.cpitch p{margin:0 0 .9rem}.codecard .gnote{margin-top:.9rem}
.cshots{display:grid;grid-template-columns:repeat(3,1fr);gap:.8rem;margin:1.2rem 0 1.6rem}.cshots figure{margin:0}.cshots img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px}.cshots figcaption{font-weight:700;font-size:.95rem;margin-top:.3rem}@media(max-width:600px){.cshots{grid-template-columns:1fr 1fr}}
.partner{font-size:.92rem;line-height:1.5;border-top:1px solid rgba(46,41,37,.2);padding-top:1rem;margin-top:1.6rem}
.kitgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:1.4rem;margin:1rem 0 2rem}.kitgrid canvas{display:block;width:100%;height:auto;border-radius:10px;border:1px solid rgba(46,41,37,.2)}.kitgrid .shb{margin-top:.7rem}
.copyblk{margin:0 0 1.4rem}.copyblk h3{margin:0 0 .4rem}.nums{display:flex;flex-wrap:wrap;gap:1rem 2.4rem;margin:0 0 1rem}.nums div{min-width:8rem}.nums b{display:block;font-family:'Passion One','Arial Black',sans-serif;font-size:2.6rem;line-height:1;color:var(--red)}
.todo{background:#fff;border:3px solid var(--red);border-radius:18px;padding:1.1rem 1.25rem;margin:0 0 1.6rem}.todo h2{margin:0 0 .3rem}
.sign label{display:block;margin:1rem 0}.sign input[type=text]{display:block;width:100%;max-width:28rem;font:inherit;padding:.6rem .7rem;border:1px solid #6b625b;border-radius:8px;margin-top:.3rem}
</style>`;

/** What each step brings, with the reached ones marked. Coach's private page only. */
function steps(c: Coach) {
  return `<ol class="csteps">${TIERS.map((t) => {
    const got = c.seats >= t.at;
    return `<li${got ? ' class="got"' : ""}><b>${t.at}</b><div><span>${esc(t.coach)}.</span>${got ? '<span class="st">Reached</span>' : ""}</div></li>`;
  }).join("")}</ol>`;
}

/** Real photos of the stops, in the order this departure reaches them. */
const SHOTS: [string, string, string][] = [
  ["chicago", "Chicago", "The Route 66 BEGIN sign on Adams Street in Chicago"], ["grand-lake", "Grand Lake", "Pickleball courts at Shangri-La Resort on Grand Lake at sunset"],
  ["amarillo", "Amarillo", "The spray-painted cars of Cadillac Ranch outside Amarillo"], ["albuquerque", "Albuquerque", "Hot-air balloons over Hotel Parq Central in Albuquerque"],
  ["la-quinta", "La Quinta Resort &amp; Club", "The pool at La Quinta Resort and Club with mountains behind"], ["santa-monica", "Santa Monica", "Santa Monica Pier and the Ferris wheel at sunset"],
];
const shots = (dep: string) => (isWest(dep) ? SHOTS : [...SHOTS].reverse())
  .map(([f, name, alt]) => `<figure><img src="/assets/cities/${f}.webp" alt="${alt}" loading="lazy"><figcaption>${name}</figcaption></figure>`).join("");

/** The public page guests book from. It pitches the tour (Mike, 24 Dec 2026: "the court time tiers don't mean anything to the guests, get
 *  that off the page and pitch the tour, not the coaches program"): no seat counts, court steps or free seats here. The words are the home page's.
 *  Same day: "our group code", never "Dana's code"; no "westbound"; nothing under the button; On the Road and the Tuesday Zoom at the
 *  bottom instead of a weekly-update sign-up. */
export function coachPage(c: Coach) {
  const n = esc(c.first), code = esc(c.code), when = esc(depShort(c.dep)), url = wetravelUrl(c.dep);
  const q = (s: string, a: string) => `<details><summary>${s}</summary><p>${a}</p></details>`;
  const body = `${CSS2}<header class="sub-hero"><div class="wrap hero-grid">
  <div class="hero-main">
    <span class="label">Route 66 Pickleball Tour</span>
    <h1>Come play Route 66 with ${n}.</h1>
    <p class="lede">${esc(c.name)} is taking a group on the Route 66 Pickleball Tour, <strong>${when}</strong>. Save <strong>${usd(OFF_PP)} per person</strong> with our group code.</p>
    <div class="orgnote"><p class="who">From ${n}</p><q>${esc(c.bio)}</q></div>
    <p><a class="cta" href="#book-group">Book with our group code</a></p>
  </div>
  <aside class="pitch">${face(c, "cface", isOn(c) ? "" : `?k=${c.token}`)}
    <h2>${esc(c.name)}</h2><p>${esc(c.cert)}<br>Teaches at ${esc(c.teaches)}</p></aside>
</div></header>
<section class="guide"><div class="wrap rally-layout">
  <div class="gmain cpitch">
    <h2>We turned an iconic road trip into a luxury bucket-list experience for pickleballers.</h2>
    <p>Eleven days and 2,400 miles of Route 66, ${isWest(c.dep) ? "from the BEGIN sign in Chicago to the end of the Santa Monica Pier" : "from the end of the Santa Monica Pier to the BEGIN sign in Chicago"}, with a maximum of 32 players and nobody behind the wheel.</p>
    <div class="cshots">${shots(c.dep)}</div>
    <h3>Mornings are the court.</h3>
    <p>Most mornings start on courts booked for our group alone, at some of the best clubs and resorts along the road. Every session has roughly 5 players per court: no paddle stacking, and never more than a 15-minute wait for your next game. There are three tournaments along the way: team doubles, blind doubles and singles. Beginner or 4.5, trophy hunter or don&rsquo;t-keep-score, there&rsquo;s a place for you.</p>
    <h3>Afternoons are the road.</h3>
    <p>You ride a luxury motorcoach with room to spread out, wifi and huge windows. We stop every couple of hours for the good stuff: Cadillac Ranch, the Blue Whale, neon signs and small-town museums.</p>
    <h3>Evenings are yours.</h3>
    <p>You&rsquo;ll stay in historic hotels in neighborhoods made for a night out. Twice we stop for two nights at a resort: Shangri-La on Grand Lake in Oklahoma, and La Quinta Resort &amp; Club in the California desert.</p>
    <h2>What&rsquo;s included.</h2>
    <p>The motorcoach, ten nights of hotels, all the pickleball, three tournaments, breakfast and lunch every day, the Kickoff Reception and the Farewell Happy Hour. Airfare and dinners are on you. A $500 deposit holds your seat.</p>
    <p><a href="/itinerary">See the day-by-day plan</a></p>
    <h2>Questions.</h2>
    <div class="faq-group">${[
      q("Do I have to be a student already?", `No. Anyone who books ${when} with ${code} is in ${esc(possessive(c.first))} group.`),
      q("Can I use another code too?", "No. It&rsquo;s one code per booking, so this one doesn&rsquo;t combine with a club code, a rally code or any other offer."),
      q("Who do I pay?", `Pickle Dot Tours. We handle every booking, payment and change under our <a href="https://pickle.tours/booking-terms">booking terms</a>. ${n} never takes payment for the tour.`),
      q("Is this level right for me?", "Players of every level travel together, and the tournaments are set up so newer players are paired with stronger ones in blind doubles."),
    ].join("")}</div>
    <p class="partner">${esc(partnerLine(c))}</p>
    <p class="gnote">${CONTACT}</p>
  </div>
  <div class="gform-card"><div class="bookgrp codecard" id="book-group">
    <p class="ckick">Use our group code</p><p class="cbig">${code}</p>
    <p class="crate"><strong>to save ${usd(OFF_PP)} per person</strong></p>
    <p class="when">${when} (${esc(depRoute(c.dep))})</p>
    <p>${wtButton(url, `Book ${when}`)}</p>
  </div></div>
</div></section>
${OTR_SECTION}
${INFO_SECTION}`;
  return page(`Come play Route 66 with ${c.name}`, `${c.name} is taking a group on the Route 66 Pickleball Tour, ${depShort(c.dep)}.`, body, { tail: `${WT_EMBED_JS}\n<script src="https://pickle.tours/webinars/widget.js" defer></script>`, url: coachUrl(c) });
}

/** Draws the post and story: the "Who's coming with me?" headline stays (Mike, 24 Dec 2026: "i didn't want the headline replaced"), with his
 *  "Join Coach ..." line under it, date and code. The tour shield is the big picture and the coach's photo the small one at its corner
 *  (Mike, 24 Dec 2026: "reverse the photo and the shield logo placement"); no photo, shield alone.
 *  "Join" is a smaller angled script word (Mike, same day). */
const KIT_JS = `
var W={post:[1080,1350],story:[1080,1920]};
function load(s){return new Promise(function(r){if(!s)return r(null);var i=new Image();i.onload=function(){r(i)};i.onerror=function(){r(null)};i.src=s;});}
function line(x,t,cx,y,size,max,fam,color){do{x.font=fam.replace('SZ',size);size-=2;}while(x.measureText(t).width>max&&size>18);x.fillStyle=color;x.fillText(t,cx,y);}
function join(x,t,cx,y,size,max,fam){var j,n,g;do{x.font="400 "+Math.round(size*.8)+"px Yesteryear";j=x.measureText('Join').width;x.font=fam.replace('SZ',size);n=x.measureText(t).width;g=size*.22;size-=2;}while(j+g+n>max&&size>18);size+=2;
 var l=cx-(j+g+n)/2;x.fillStyle='#C51D1A';x.fillText(t,l+j+g+n/2,y);x.save();x.translate(l+j/2,y-size*.14);x.rotate(-.2);x.font="400 "+Math.round(size*.8)+"px Yesteryear";x.fillStyle='#0135A4';x.fillText('Join',0,0);x.restore();}
function draw(cv,kind,logo,photo){
 var w=W[kind][0],h=W[kind][1],x=cv.getContext('2d'),s=kind==='story',cx=w/2;cv.width=w;cv.height=h;x.textAlign='center';x.textBaseline='alphabetic';
 var P="700 SZpx 'Passion One'",B="700 SZpx 'Barlow Condensed'";
 x.fillStyle='#FFF4E0';x.fillRect(0,0,w,h);
 [['#C51D1A',0],['#F2B51D',16],['#04421D',32]].forEach(function(b){x.fillStyle=b[0];x.fillRect(0,24+b[1],w,16);x.fillRect(0,h-88+b[1],w,16);});
 var y=s?290:172;line(x,"WHO'S COMING",cx,y,s?180:140,w-110,P,'#04421D');line(x,'WITH ME?',cx,y+(s?152:116),s?180:140,w-110,P,'#C51D1A');
 var r=s?225:140,cy=y+(s?430:290);
 if(logo){var h2=2*r,w2=h2*logo.width/logo.height;x.drawImage(logo,cx-w2/2,cy-r,w2,h2);}
 if(photo){var m=Math.min(photo.width,photo.height),pr=logo?r*.56:r,px=logo?cx+r*.95:cx,py=logo?cy+r-pr-6:cy;x.save();x.beginPath();x.arc(px,py,pr,0,7);x.clip();x.drawImage(photo,(photo.width-m)/2,(photo.height-m)/2,m,m,px-pr,py-pr,2*pr,2*pr);x.restore();x.lineWidth=12;x.strokeStyle='#0135A4';x.beginPath();x.arc(px,py,pr,0,7);x.stroke();}
 y=cy+r+(s?112:82);join(x,'Coach '+K.name,cx,y,s?92:76,w-120,B);y+=s?92:72;line(x,K.when,cx,y,s?88:72,w-140,B,'#0135A4');line(x,'for an 11-day pickleball adventure',cx,y+(s?76:60),s?64:52,w-140,B,'#2E2925');
 var tw=s?820:760,th=s?300:232,ty=y+(s?120:88);x.fillStyle='#C51D1A';x.beginPath();x.roundRect(cx-tw/2,ty,tw,th,18);x.fill();
 x.fillStyle='#FFF4E0';for(var i=0;i<8;i++){[cx-tw/2,cx+tw/2].forEach(function(e){x.beginPath();x.arc(e,ty+th*(i+.5)/8,9,0,7);x.fill();});}
 line(x,'BOOK WITH CODE',cx,ty+th*.27,s?58:48,tw-90,B,'#fff');line(x,K.code,cx,ty+th*.63,s?112:90,tw-90,P,'#E7FB20');line(x,'FOR OUR GROUP PRICE',cx,ty+th*.88,s?58:48,tw-90,B,'#fff');
 var fy=ty+th+(s?90:54);line(x,K.url,cx,fy,s?46:38,w-140,B,'#04421D');
 line(x,'#ad',cx,fy+(s?62:44),s?46:38,w-120,"700 SZpx 'Barlow Condensed'",'#2E2925');
 line(x,'Pickle Dot Tours \\u00b7 CST 2175274-50 \\u00b7 Fla. Seller of Travel Reg. No. ST150318 \\u00b7 WA UBI 606297094',cx,h-(s?130:102),s?24:19,w-120,"400 SZpx 'Atkinson Hyperlegible Next'",'#2E2925');
}
Promise.all([document.fonts.load("700 60px 'Passion One'"),document.fonts.load("700 60px 'Barlow Condensed'"),document.fonts.load("400 30px 'Atkinson Hyperlegible Next'"),load('/assets/route66-pickleball-tour-logo.png'),load(K.photo),document.fonts.load("400 60px Yesteryear")]).then(function(a){
 document.querySelectorAll('canvas[data-k]').forEach(function(cv){draw(cv,cv.dataset.k,a[3],a[4]);});document.body.dataset.kit='ready';});
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
 if(b.dataset.save){document.querySelector('canvas[data-k="'+b.dataset.save+'"]').toBlob(function(bl){var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=K.code+'-'+b.dataset.save+'.png';a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},4000);},'image/png');}
 if(b.dataset.copy){var t=document.getElementById(b.dataset.copy).textContent;navigator.clipboard.writeText(t).then(function(){b.textContent='Copied';},function(){b.textContent='Select the text and copy it';});}});`;

/** The coach's own page: seats, earnings, contract, and the "join me" kit. */
export function kitPage(c: Coach) {
  const t = texts(c), next = nextTier(c.seats), k = `?k=${c.token}`, free = freeSeats(c.seats), fees = feeSeats(c) * FEE_PP;
  const data = JSON.stringify({ name: coachName(c).slice(6), code: c.code, when: `in ${meets(c).city} on ${meets(c).day}, 2027`, url: coachUrl(c).replace("https://", ""), photo: c.photo ? photoUrl(c, k) : "" }).replace(/</g, "\\u003c");
  const copy = (id: string, title: string, text: string) => `<div class="copyblk"><h3>${title}</h3><div class="postbox" id="${id}">${esc(text)}</div><button type="button" class="shb shb-copy" data-copy="${id}" style="margin-top:.6rem">Copy</button></div>`;
  const body = `${CSS2}<header class="sub-hero"><div class="wrap"><span class="label">Your coach page</span><h1>${esc(c.first)}, here&rsquo;s your kit.</h1>
  <p class="lede">${esc(depText(c.dep))}. Keep this page&rsquo;s link to yourself.</p></div></header>
<section class="guide"><div class="wrap gmain">
  ${c.off_at ? `<div class="todo"><h2>Your page and code are off.</h2><p>Please stop sharing them. Questions? Email mike@pickle.tours.</p></div>` : c.approved_at ? "" : `<div class="todo"><h2>Hold off on sharing for now.</h2><p>We&rsquo;re checking your details. We&rsquo;ll email you when your page and code ${esc(c.code)} are switched on. You can look over everything below meanwhile.</p></div>`}
  ${c.contract ? "" : `<div class="todo"><h2>${free ? "Sign to claim your free seat." : "Sign the coach agreement."}</h2><p>It has to be signed before we can apply any free seat.</p><p><a class="cta cta-red" style="width:auto" href="${coachSignUrl(c)}">Read and sign</a></p></div>`}
  <h2>Your group so far.</h2>
  <div class="nums"><div><b>${c.seats}</b>${c.seats === 1 ? "seat" : "seats"} booked, yours included</div><div><b>${courtsOf(c.seats)}</b>${courtsOf(c.seats) === 1 ? "court" : "courts"}</div><div><b>${free}</b>free ${free === 1 ? "seat" : "seats"} earned</div><div><b>${usd(fees)}</b>in fees once they travel</div></div>
  <div class="meter" role="img" aria-label="${c.seats} of 24 seats"><i style="width:${Math.min(100, (c.seats / 24) * 100)}%"></i></div>
  <p>${next ? `${next.at - c.seats} more ${next.at - c.seats === 1 ? "seat" : "seats"} to go: ${esc(next.short.charAt(0).toLowerCase() + next.short.slice(1))}.` : `You&rsquo;re the featured coach. Every passenger on your departure gets <a href="/coach/${c.slug}/packet${k}">your packet</a>.`} You earn ${usd(FEE_PP)} for every person who travels on your code, and they each save ${usd(OFF_PP)}.</p>
  ${steps(c)}
  <h2>Who&rsquo;s coming with you?</h2>
  <div class="kitgrid"><div><canvas data-k="post" role="img" aria-label="Post image: Who's coming with me? ${esc(promoLine(c))}"></canvas><button type="button" class="shb shb-mail" data-save="post">Save the post</button></div>
  <div><canvas data-k="story" role="img" aria-label="Story image: Who's coming with me? ${esc(promoLine(c))}"></canvas><button type="button" class="shb shb-mail" data-save="story">Save the story</button></div>
  <div><h3>Your page</h3><p><a href="${coachUrl(c)}${isOn(c) ? "" : k}">See your page</a>. It&rsquo;s where your players read about you and book.</p><h3>Your flyer</h3><p><a href="/coach/${c.slug}/flyer${k}">Print your flyer</a>, with a QR code to your page, for lessons and club notice boards.</p></div></div>
  <h2>Words to go with them.</h2>
  ${copy("w-post", "Social post", t.post)}${copy("w-text", "Text message", t.text)}${copy("w-mail", `Email, subject &ldquo;${esc(t.subject)}&rdquo;`, t.email)}
  <p>Two rules. Start every social post with #ad, and leave the #ad showing on the picture; in a text, an email or in person, say you earn a fee. And never post tour prices. The rest are in the <a href="${TERMS_URL}">Coach Program Terms</a>.</p>
</div></section>`;
  return page(`${c.first}'s coach kit`, "Your coach kit", body, { analytics: false, tail: `<script>var K=${data};${KIT_JS}</script>` });
}

const SHEET = `@page{size:letter;margin:.5in}*{box-sizing:border-box}body{margin:0;background:#ddd;font-family:'Atkinson Hyperlegible Next',Arial,sans-serif;color:#2E2925;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{width:7.5in;min-height:9.9in;margin:24px auto;background:#FEEFD0;border:3px solid #0135A4;border-radius:28px;padding:.42in .5in;display:flex;flex-direction:column;gap:.17in}
h1{font-family:'Passion One','Arial Black',sans-serif;color:#D40000;font-size:58px;line-height:.98;margin:0;text-wrap:balance}h2{font-family:'Passion One','Arial Black',sans-serif;color:#0135A4;font-size:28px;line-height:1;margin:0}p{margin:0;font-size:17px;line-height:1.45}
.top{display:grid;grid-template-columns:2.5in 1fr;gap:.32in;align-items:center}.pic{width:2.5in;height:2.5in;object-fit:cover;border-radius:50%;border:7px solid #0135A4;background:#fff}.pic.nophoto{object-fit:contain;border:0;border-radius:0;background:none}
.logo{height:.9in}.tick{background:#C51D1A;color:#fff;border-radius:14px;text-align:center;padding:.1in}.tick span{display:block;font:700 24px 'Barlow Condensed',sans-serif}.tick b{display:block;font:700 50px/1 'Passion One',sans-serif;color:#E7FB20;overflow-wrap:anywhere}
.row{display:grid;grid-template-columns:1.6in 1fr;gap:.3in;align-items:center}.qr{width:1.6in;height:1.6in;background:#fff;padding:.12in;border-radius:12px}.qr svg{width:100%;height:100%;display:block}.fine{font-size:12px;line-height:1.45;margin-top:auto}
.bar{text-align:center;margin:16px}.bar button{font:700 18px 'Barlow Condensed',sans-serif;background:#D40000;color:#fff;border:0;border-radius:999px;padding:12px 28px;cursor:pointer}@media print{body{background:#fff}.bar{display:none}.sheet{margin:0 auto;min-height:0;height:9.9in}}`;
const FINE = "Pickle Dot Tours, St. Louis, MO. 1-888-774-DINK. CA Registered Seller of Travel CST 2175274-50. WA Seller of Travel UBI 606297094. Fla. Seller of Travel Reg. No. ST150318.";
const sheet = (title: string, inner: string) => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><meta name="robots" content="noindex,nofollow">${FONTS}<style>${SHEET}</style></head><body><div class="bar"><button type="button" onclick="window.print()">Print or save as PDF</button></div><main class="sheet">${inner}</main></body></html>`;

export function coachFlyer(c: Coach, qr: string) {
  return sheet(`${c.first}'s Route 66 flyer`, `<div class="top">${face(c, "pic", `?k=${c.token}`)}<div><h1>Come play Route&nbsp;66 with ${esc(c.first)}.</h1><h2 style="margin-top:.12in">Join ${esc(coachName(c))} in ${meets(c).city} on ${esc(meets(c).day)}, 2027 for an 11&#8209;day pickleball adventure.</h2></div></div>
<p>The Route 66 Pickleball Tour, <strong>${esc(depShort(c.dep))}</strong> (${esc(depRoute(c.dep))}), by motorcoach, with grand hotels, two resort stays, three tournaments, and breakfast and lunch every day.</p>
<p>Mornings on courts booked for our group alone, with roughly 5 players per court and no paddle stacking. Afternoons on the old road, with stops like Cadillac Ranch and the Blue Whale. Evenings yours to enjoy.</p>
<div class="tick"><span>Book with code</span><b>${esc(c.code)}</b><span>for our group price</span></div>
<div class="row"><div class="qr" role="img" aria-label="QR code to ${esc(possessive(c.first))} page">${qr}</div><div><h2>See the tour and book</h2><p style="margin-top:.08in">Scan the code, or go to<br><strong>${esc(coachUrl(c).replace("https://", ""))}</strong></p></div></div>
<img class="logo" style="align-self:center" src="/assets/route66-pickleball-tour-logo.png" alt="Route 66 Pickleball Tour">
<p class="fine">${esc(partnerLine(c))}<br>${FINE}</p>`);
}

/** Goes to every passenger on the departure once the coach is featured (24 seats). */
export function packetPage(c: Coach, mine = false) {
  return sheet(`Meet ${c.name}`, `<div class="top">${face(c, "pic", mine ? `?k=${c.token}` : "")}<div><h2>Your featured coach</h2><h1 style="margin-top:.08in">Meet ${esc(c.name)}.</h1></div></div>
<p><strong>${esc(c.cert)}. Teaches at ${esc(c.teaches)}.</strong></p>
<p>&ldquo;${esc(c.bio)}&rdquo;</p>
<h2>On your departure</h2>
<p>${esc(c.first)} is traveling with you on ${esc(depShort(c.dep))} and leads the small group clinics for half of each regular club session. The clinics are open to everyone on the tour, whatever your level.</p>
<h2>Before you go</h2>
<p>Think of one shot you&rsquo;d like to fix along the way, and tell ${esc(c.first)} at the welcome reception.</p>
<img class="logo" style="align-self:center;margin-top:.1in" src="/assets/route66-pickleball-tour-logo.png" alt="Route 66 Pickleball Tour">
<p class="fine">${esc(partnerLine(c))}<br>${FINE}</p>`);
}

export function agreementPage(c: Coach, error = "") {
  const li = (s: string) => `<li>${s}</li>`;
  const body = `${CSS2}<header class="sub-hero"><div class="wrap"><h1>Coach agreement</h1><p class="lede">Between ${esc(c.name)} and Nichols &amp; Company dba Pickle Dot Tours, for ${esc(depText(c.dep))}.</p></div></header>
<section class="guide"><div class="wrap gmain">
  <p>By signing, you agree to the <a href="${TERMS_URL}" target="_blank" rel="noopener">Coach Program Terms</a> in full. The parts that matter most:</p>
  <ul>${[
    "Your seat is free at 12 seats booked with your code, yours included. A second seat is free at 24.",
    "The count is final on the balance date, 75 days before departure. If your group is below 12 or 24 then, you pay for the seat that is no longer earned.",
    `You earn ${usd(FEE_PP)} for each person who travels on your code, not counting you or a free seat, paid within 30 days after the departure ends.`,
    "You carry your own coaching liability insurance and send us proof before you teach.",
    "You teach only on the courts and in the sessions we confirm, and only where the host club agrees.",
    "You are an independent coach. You start every social post with #ad, say you earn a fee anywhere else you share your code, and never take payment for the tour.",
    `This line stays on your page and every printed piece: &ldquo;${esc(partnerLine(c))}&rdquo;`,
  ].map(li).join("")}</ul>
  ${c.contract ? `<div class="todo"><h2>Signed.</h2><p>Signed by ${esc(c.contract.name)} on ${esc(new Date(c.contract.at).toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "long", timeStyle: "short" }))} Central.</p></div>` : `
  <form class="sign" method="POST">${error ? `<p role="alert"><strong>${esc(error)}</strong></p>` : ""}
    <label><input type="checkbox" name="agree" value="yes" required> I have read the Coach Program Terms and agree to them. My typed name is my signature.</label>
    <label>Type your full name<input type="text" name="signature" autocomplete="name" maxlength="120" required></label>
    <button class="cta cta-red" style="width:auto" type="submit">Sign the agreement</button></form>`}
</div></section>`;
  return page("Coach agreement", "Coach agreement", body, { analytics: false });
}

// ---------- emails ----------
const link = (label: string, href: string) => `<a href="${esc(href)}">${esc(label)}</a>`;
const mail = (to: string, subject: string, paras: (string | [string, string, string])[]): Mail => ({
  to, subject, reply_to: "Mike Nichols <mike@pickle.tours>",
  html: layout(paras.map((p) => (typeof p === "string" ? `<p>${esc(p)}</p>` : `<p>${esc(p[0])} ${link(p[1], p[2])}</p>`)).join("") + "<p>Mike Nichols<br>Pickle Dot Tours &middot; 1-888-774-DINK</p>"),
  text: paras.map((p) => (typeof p === "string" ? p : `${p[0]} ${p[1]}: ${p[2]}`)).join("\n\n") + "\n\nMike Nichols\nPickle Dot Tours · 1-888-774-DINK",
});

export const welcomeEmail = (c: Coach) => mail(c.email, "Your Route 66 coach page and kit", [
  `Hi ${c.first},`,
  `Thanks for signing up to bring a group on the Route 66 Pickleball Tour, ${depShort(c.dep)}. Your page, flyer, post, story and wording are made, with your name and code ${c.code} on them.`,
  ["Look them over on", "your coach page", coachKitUrl(c)],
  "Please hold off on sharing until we email you that your code is on. We check every coach's details first.",
  "Before we switch on your page and code, please reply with a photo of your coaching certificate and your proof of insurance.",
  `Once it's on, everyone who books with your code saves ${usd(OFF_PP)}, and you earn ${usd(FEE_PP)} for each person who travels.`,
  "Keep that link to yourself, because it also shows your bookings. Questions? Just reply.",
]);
export const liveEmail = (c: Coach) => mail(c.email, `Your code ${c.code} is on`, [
  `Hi ${c.first},`, `Your page is live and ${c.code} works at checkout for ${depShort(c.dep)}. You can start sharing.`,
  ["Everything you need is on", "your coach page", coachKitUrl(c)], ["The page to send your players is", `${possessive(c.first)} page`, coachUrl(c)],
]);
export const tierEmail = (c: Coach, to: string) => {
  const t = tierOf(c.seats)!;
  return mail(to, to === c.email ? `Your group reached ${t.at} seats` : `${c.name}'s group reached ${t.at} seats`, [
    ...(to === c.email ? [`Hi ${c.first},`] : [`${c.name}, code ${c.code}, ${depText(c.dep)}.`]),
    `${c.seats} seats are booked with ${to === c.email ? "your" : "the"} code. This step brings: ${t.coach.charAt(0).toLowerCase() + t.coach.slice(1)}.`,
    ...(freeSeats(c.seats) && !c.contract ? [(to === c.email ? ["To claim your free seat, please", "sign the coach agreement", coachSignUrl(c)] : "The agreement isn't signed yet, so don't apply a free seat.") as any] : []),
    ...(to !== c.email && t.at === 18 ? ["Pick the souvenir now if you like, but order it after the count is settled on the balance date."] : []),
    ...(to !== c.email && t.at === 24 ? [["Send their packet to every passenger from", "Coaches on work.pickle.tours", `https://work.pickle.tours/#k/${c.slug}`] as any] : []),
  ]);
};
export const teamEmail = (c: Coach, card: string) => mail("", `New coach sign-up: ${c.name}`, [
  `${c.name}, ${c.cert}, teaches at ${c.teaches}.`, `${depText(c.dep)}. Code ${c.code}. Expects ${c.expected || "didn't say"}.`, `${c.email} · ${c.phone}`,
  ...(card ? [["Their card is on", "01 - Inbound", card] as [string, string, string]] : []), ["Their page and code stay off until you approve them on", "work.pickle.tours", `https://work.pickle.tours/#k/${c.slug}`],
]);
/** To each passenger on the departure once the coach is featured. */
export function packetEmail(c: Coach, to: string, first: string): Mail {
  const hi = first ? `Hi ${first},` : "Hello,";
  const lead = `${c.name} is the featured coach on your Route 66 departure, ${depShort(c.dep)}, and is traveling with you.`;
  const who = `${c.cert}. Teaches at ${c.teaches}.`;
  const what = `${c.first} leads the small group clinics for half of each regular club session. They're open to everyone on the tour, whatever your level.`;
  const ask = `Before you go, think of one shot you'd like to fix along the way, and tell ${c.first} at the welcome reception.`;
  const pic = c.photo ? `<img src="${esc(coachUrl(c))}/photo" alt="${esc(c.name)}" width="180" height="180" style="display:block;width:180px;height:180px;object-fit:cover;border-radius:90px;margin:0 0 16px">` : "";
  return {
    to, subject: `Meet ${c.name}, the featured coach on your tour`, reply_to: "hello@pickle.tours",
    html: layout(`${pic}<p>${esc(hi)}</p><p>${esc(lead)}</p><p><strong>${esc(who)}</strong></p><p>&ldquo;${esc(c.bio)}&rdquo;</p><p>${esc(what)}</p><p>${esc(ask)}</p><p>${link(`See ${possessive(c.first)} introduction`, packetUrl(c))}</p><p>Pickle Dot Tours &middot; 1-888-774-DINK</p><p style="font-size:13px">${esc(partnerLine(c))}</p>`),
    text: [hi, lead, who, `"${c.bio}"`, what, ask, `See ${possessive(c.first)} introduction: ${packetUrl(c)}`, "Pickle Dot Tours · 1-888-774-DINK", partnerLine(c)].join("\n\n"),
  };
}
export const signedEmail = (c: Coach, to: string) => mail(to, `Coach agreement signed: ${c.name}`, [
  `${c.contract!.name} signed the Coach Program Terms, version ${c.contract!.version}, on ${new Date(c.contract!.at).toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "long", timeStyle: "short" })} Central, for ${depText(c.dep)}.`,
  ["Read them at", "Coach Program Terms", TERMS_URL],
]);
