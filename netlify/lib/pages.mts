/** HTML for the club sign-up flow (clubs get a tracked short link, not a page). Brand: Guide v1.3 tokens. */
import { ClubRecord, esc, discountText, CODE_SUFFIX, TERMS_VERSION, normCodePrefix, STATES, SITE, TERMS_URL } from "./clubs.mts";
import type { Signup } from "../functions/club-signup.mts";

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Passion+One:wght@700&family=Barlow+Condensed:wght@600;700&family=Atkinson+Hyperlegible+Next:ital,wght@0,400;0,700;1,400&family=Yesteryear&display=swap" rel="stylesheet">`;

const GTM_HEAD = `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-M5XQRL26');</script>
<script src="/assets/meta-pixel.js" defer></script>`;

const CSS = `
:root{--green:#04421D;--green-line:#1C6234;--optic:#E7FB20;--blue:#30BCED;--orange:#FC5130;--white:#FFFAFF;
--chalk:#F7F5EE;--ink:#14211F;--muted:#6B7A70;--rule:#DBD7CA}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--chalk);color:var(--ink);font:400 18px/1.75 'Atkinson Hyperlegible Next',system-ui,-apple-system,'Segoe UI',sans-serif}
a{color:var(--green)}
.label{font:700 .95rem/1.4 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.14em}
h1,h2{font-family:'Passion One','Arial Black',sans-serif;font-weight:700;line-height:1.1;margin:.2em 0 .4em}
.script{font-family:Yesteryear,cursive;font-size:clamp(28px,4vw,40px);color:var(--optic);line-height:1}
.wrap{max-width:62rem;margin:0 auto;padding:0 16px}
.notice{background:var(--orange);color:var(--white);text-align:center;padding:.7rem 16px;font:700 1rem/1.4 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase}
.hero{position:relative;color:var(--white);background:var(--green);}
.hero::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,66,29,.82),rgba(4,66,29,.95))}
.hero .wrap{position:relative;padding:3rem 16px 3.5rem;display:grid;gap:1.6rem}
.marks{display:flex;align-items:center;gap:1.2rem;flex-wrap:wrap}
.marks img{height:96px;width:auto}
.clublogo{height:96px;max-width:200px;object-fit:contain;background:var(--white);padding:8px;border-radius:6px}
.monogram{height:96px;min-width:96px;padding:0 14px;display:grid;place-items:center;background:var(--white);color:var(--green);border-radius:6px;font:400 2rem 'Passion One','Arial Black',sans-serif}
.x{font:700 1.6rem 'Barlow Condensed';color:var(--optic)}
.hero h1{font-size:clamp(2rem,5.5vw,3.6rem);margin:0}
.hero p{max-width:40rem;margin:0}
.codebox{display:inline-grid;gap:.2rem;background:var(--optic);color:var(--green);padding:1rem 1.4rem;box-shadow:5px 5px 0 var(--ink);justify-self:start}
.codebox b{font:400 clamp(2rem,6vw,3rem)/1 'Passion One','Arial Black',sans-serif;letter-spacing:.04em}
section{padding:3rem 0;border-bottom:1px solid var(--rule)}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:1rem;margin-top:1.4rem}
.fact{background:var(--white);border:2px solid var(--green);padding:1rem 1.2rem}
.fact .label{color:var(--green)}
.btn{display:inline-block;font:700 1.05rem/1 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.12em;text-decoration:none;border:0;cursor:pointer;
background:var(--optic);color:var(--green);padding:1rem 1.8rem;box-shadow:4px 4px 0 var(--ink)}
.btn.dark{background:var(--green);color:var(--optic)}
.btn:disabled{opacity:.45;cursor:not-allowed}
form.stack{display:grid;gap:1rem;max-width:36rem}
input[type=text],input[type=email],input[type=tel]{width:100%;font:400 1rem 'Atkinson Hyperlegible Next',system-ui,-apple-system,'Segoe UI',sans-serif;padding:.75rem .9rem;border:2px solid var(--green);background:var(--white)}
.field{display:grid;gap:.35rem}
.row{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem}.row.short{grid-template-columns:1fr 12rem}@media(max-width:560px){.row,.row.short{grid-template-columns:1fr}}
.hint{font-size:15px;color:var(--muted);margin:0}
.ok{color:var(--green-line);font-weight:700}.bad{color:#B3261E;font-weight:700}
.step{background:var(--white);border-left:6px solid var(--optic);padding:1.4rem 1.4rem 1.6rem;margin:1.2rem 0;box-shadow:0 1px 0 var(--rule)}
.step h2{font-size:1.5rem}
.prefix{display:flex;align-items:stretch;flex-wrap:wrap}.prefix input{flex:1 1 10rem;min-width:0;width:auto}.prefix span{display:flex;align-items:center;padding:.5rem .7rem;background:var(--green);color:var(--white);font:700 1rem 'Barlow Condensed';overflow-wrap:anywhere}
h1,h2,p,label{overflow-wrap:break-word}
.check{display:flex;gap:.7rem;align-items:flex-start}.check input{margin-top:.45rem;width:20px;height:20px;flex:none}
footer{padding:2rem 0 3rem;font-size:15px;color:var(--muted)}
footer.pdt-foot .pdt-grid{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:1.5rem 2.5rem}
footer.pdt-foot .pdt-legal{flex:1 1 100%;order:3;margin:0;font-size:10px;line-height:1.6;letter-spacing:.01em}
footer.pdt-foot .pdt-right{flex:0 1 auto;order:2;margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;text-align:right;gap:.75rem}
footer.pdt-foot .pdt-right nav{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.4rem 1.1rem}
footer.pdt-foot .sot-phone{margin:0;font-weight:700;font-size:clamp(1.2rem,3vw,1.5rem);line-height:1.2;letter-spacing:.01em}
footer.pdt-foot .sot-phone a{text-decoration:none}
footer.pdt-foot .pdt-logo{width:220px;max-width:100%;height:auto;display:block}
.pdt-social{display:flex;gap:18px;justify-content:flex-end;margin:12px 0 0}.pdt-social a{color:var(--ink);display:inline-flex}.pdt-social a:hover{color:var(--green)}@media (max-width:640px){.pdt-social{justify-content:flex-start}}
@media (max-width:640px){footer.pdt-foot .pdt-right{order:0;align-items:flex-start;text-align:left}footer.pdt-foot .pdt-right nav{justify-content:flex-start}}
@media(max-width:600px){.marks img,.clublogo,.monogram{height:72px}.hero .wrap{padding:2rem 16px 2.6rem}}
`;

function shell(title: string, body: string, opts: { noindex?: boolean; desc?: string } = {}) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>${opts.desc ? `<meta name="description" content="${esc(opts.desc)}">` : ""}
${opts.noindex ? '<meta name="robots" content="noindex,nofollow">' : ""}
<link rel="icon" href="${SITE}/assets/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="${SITE}/assets/favicon-180.png">
${FONTS}<style>${CSS}</style>${GTM_HEAD}</head><body>${body}</body></html>`;
}

function clubMark(c: ClubRecord) {
  if (c.logo_url) return `<img class="clublogo" src="${esc(c.logo_url)}" alt="${esc(c.club_name)} logo">`;
  const initials = c.club_name.split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w) && !/^(the|of|and|club|pickleball)$/i.test(w)).map((w) => w[0]).join("").slice(0, 3).toUpperCase() || "PB";
  return `<span class="monogram" aria-hidden="true">${esc(initials)}</span>`;
}

const FOOT = `<footer class="pdt-foot">
  <div class="wrap pdt-grid">
    <p class="pdt-legal">Pickle Dot Tours | St. Louis, MO USA<br>CA Registered Seller of Travel CST 2175274-50<br>WA Seller of Travel UBI 606297094<br>Fla. Seller of Travel Reg. No. ST150318<br>Registration as a Seller of Travel does not constitute approval by the State of California.<br>&copy; 2026 Nichols &amp; Company</p>
    <div class="pdt-right">
      <nav aria-label="Footer"><a href="mailto:hello@pickle.tours">hello@pickle.tours</a> <a href="https://pickle.tours/terms">Terms</a> <a href="https://pickle.tours/privacy">Privacy</a></nav>
      <p class="pdt-social"><a href="https://www.facebook.com/pickle.tours/" target="_blank" rel="noopener" aria-label="Pickle Dot Tours on Facebook" data-social="facebook" data-social-at="footer"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z"/></svg></a> <a href="https://www.instagram.com/pickle.dot.tours/" target="_blank" rel="noopener" aria-label="Pickle Dot Tours on Instagram" data-social="instagram" data-social-at="footer"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2.2c3.2 0 3.58 0 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s0 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.65.07-4.85.07s-3.58 0-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s0-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zm0 4.86a4.94 4.94 0 1 0 0 9.88 4.94 4.94 0 0 0 0-9.88zm0 8.15a3.21 3.21 0 1 1 0-6.42 3.21 3.21 0 0 1 0 6.42zm5.14-9.5a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3z"/></svg></a> <a href="https://www.youtube.com/@pickle-dot-tours" target="_blank" rel="noopener" aria-label="Pickle Dot Tours on YouTube" data-social="youtube" data-social-at="footer"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z"/></svg></a></p>
      <p class="sot-phone"><a href="tel:+18887743465">Call or text 1-888-774-DINK</a> &middot; <a href="https://pickle.tours/callmike" target="_blank" rel="noopener" data-cta="footer-video-call">Book a video call</a></p>
      <img class="pdt-logo" src="${SITE}/assets/pdt-wordmark-green.png" alt="Pickle Dot Tours" width="640" height="164">
      <p class="pdt-tag" style="margin:8px 0 0;font-weight:700">Great American Pickleball Adventures</p>
    </div>
  </div>
</footer>`;

/** Four-step sign-up: A slug, B code, C terms, D mailing list. */
export function joinPage(c: ClubRecord, open: boolean, error?: string) {
  const name = esc(c.club_name);
  const prefix = normCodePrefix(c.suggested_code);
  const closed = open ? "" : `<div class="notice">Sign-up opens once the club agreement is final. You can look around — we'll email you when it's ready.</div>`;
  const body = `${closed}
<header class="hero"><div class="wrap">
  <div class="marks">${clubMark(c)}<span class="x">×</span><img src="${SITE}/assets/route66-pickleball-tour-logo.png" alt="Route 66 Pickleball Tour" width="87" height="96"></div>
  <h1>Set up ${name}'s club link</h1>
  <p>Four quick steps. When you finish, your club link goes live and your members' code starts working at booking.</p>
</div></header>
<main class="wrap">
${error ? `<p class="bad" role="alert" style="margin-top:1.4rem">${esc(error)}</p>` : ""}
<form method="POST" action="/api/club-register" id="join">
  <input type="hidden" name="token" value="${esc(c.token)}">
  <div class="step"><p class="label">Step A</p><h2>Choose your club link</h2>
    <div class="prefix"><span>route66pickleballtour.com/</span><input type="text" name="slug" id="slug" value="${esc(c.suggested_slug)}" required maxlength="40" autocapitalize="none" spellcheck="false"></div>
    <p class="hint" id="slug-msg">Letters, numbers and dashes. Put this link in your member emails; it takes members to the tour and lets us credit your club.</p></div>
  <div class="step"><p class="label">Step B</p><h2>Choose your members' code</h2>
    <div class="prefix"><input type="text" name="code" id="code" value="${esc(prefix)}" required maxlength="6" style="text-transform:uppercase"><span>${CODE_SUFFIX}</span></div>
    <p class="hint" id="code-msg">Members type this at checkout to save ${esc(discountText())}.</p></div>
  <div class="step"><p class="label">Step C</p><h2>Agree to the referral terms</h2>
    <p>An exclusive $500 discount for ${esc(c.club_name || "your club's")} members plus $500 for ${esc(c.club_name || "your club")} with every booking. We pay the club within 30 days after the trip ends and handle every booking and payment.</p>
    <p><a href="${TERMS_URL}" target="_blank" rel="noopener">Read the Club Referral Agreement</a> (version ${TERMS_VERSION}).</p>
    <div class="field"><label class="label" for="sn">Your name</label><input type="text" id="sn" name="signer_name" required autocomplete="name" value="${esc(c.contact_name ?? "")}"></div>
    <div class="field"><label class="label" for="st">Your title at the club</label><input type="text" id="st" name="signer_title" required></div>
    <div class="field"><label class="label" for="se">Your email</label><input type="email" id="se" name="signer_email" required autocomplete="email" value="${esc(c.contact_email ?? "")}"></div>
    <label class="check"><input type="checkbox" name="agree" value="yes" required><span>I'm authorized to act for ${name}, and the club agrees to the Club Referral Agreement.</span></label></div>
  <div class="step"><p class="label">Step D</p><h2>Stay in the loop</h2>
    <label class="check"><input type="checkbox" name="optin" value="yes" checked><span>Send me club partner updates — departure news, member flyers and booking-day reminders. Unsubscribe anytime.</span></label></div>
  <p style="margin:2rem 0 3rem"><button class="btn dark" type="submit" ${open ? "" : "disabled"}>Activate our link</button></p>
</form>
<script>
(function(){
  var t=document.querySelector('[name=token]').value;
  function check(kind,el,msg,fmt){var v=el.value;if(!v){return}
    fetch('/api/club-check?kind='+kind+'&value='+encodeURIComponent(v)+'&token='+t).then(function(r){return r.json()}).then(function(j){
      msg.className='hint '+(j.ok?'ok':'bad');msg.textContent=j.ok?fmt(j.value)+' is available.':j.message;}).catch(function(){})}
  var s=document.getElementById('slug'),sm=document.getElementById('slug-msg'),c=document.getElementById('code'),cm=document.getElementById('code-msg'),tm;
  s.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(function(){check('slug',s,sm,function(v){return 'route66pickleballtour.com/'+v})},350)});
  c.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(function(){check('code',c,cm,function(v){return v})},350)});
  check('slug',s,sm,function(v){return 'route66pickleballtour.com/'+v});check('code',c,cm,function(v){return v});
})();
</script>
</main>${FOOT}`;
  return shell(`Set up ${c.club_name}'s club link`, body, { noindex: true });
}

export function donePage(c: ClubRecord, url: string) {
  const r = c.registration!;
  const body = `<header class="hero"><div class="wrap">
  <span class="script">You're live!</span>
  <h1>${esc(c.club_name)} is on Route 66.</h1>
  <p>Your club link: <a style="color:var(--optic)" href="${esc(url)}">${esc(url.replace(/^https?:\/\//, ""))}</a></p>
  <div class="codebox"><span class="label">Members' code</span><b>${esc(r.code)}</b></div>
  <p>Mike will email your final member flyer and email graphic, with this link and code on them, to ${esc(r.signer_email)}. Questions? Call 1-888-774-DINK.</p>
  </div></header>${FOOT}`;
  return shell(`${c.club_name} is live`, body, { noindex: true });
}

export function notFound() {
  return shell("Page not found | Route 66 Pickleball Tour", `<header class="hero"><div class="wrap">
  <h1>That exit isn't on our map.</h1><p>The page you're after doesn't exist (or isn't live yet).</p>
  <p><a class="btn" href="${SITE}/">Back to the tour</a></p></div></header>${FOOT}`, { noindex: true });
}

/** Self-serve registration (/clubs/register), linked from the MailerLite welcome email. */
export function registerPage(v: Signup, open: boolean, error?: string, blocked = false) {
  if (blocked) {
    return shell("Not available in your state yet | Route 66 Pickleball Tour", `<header class="hero"><div class="wrap">
  <h1>We're not there yet.</h1>
  <p>Thanks, ${esc(v.contact_name || "friend")}. The club referral program isn't open to clubs in ${esc(STATES[v.state] ?? v.state)} yet.
  Mike has your details and will be in touch personally.</p>
  <p><a class="btn" href="${SITE}/">See the tour</a></p></div></header>${FOOT}`, { noindex: true });
  }
  const closed = open ? "" : `<div class="notice">Registration isn't open yet. We'll email you when it is.</div>`;
  const opt = (code: string) => `<option value="${code}"${v.state === code ? " selected" : ""}>${esc(STATES[code])}</option>`;
  const f = (id: keyof Signup, label: string, type = "text", extra = "") =>
    `<div class="field"><label class="label" for="${id}">${label}</label><input type="${type}" id="${id}" name="${id}" value="${esc(v[id])}" ${extra}></div>`;
  const body = `${closed}
<header class="hero"><div class="wrap">
  <div class="marks"><img src="${SITE}/assets/route66-pickleball-tour-logo.png" alt="Route 66 Pickleball Tour" width="87" height="96"></div>
  <h1>Register for club referral commission</h1>
  <p>An exclusive $500 discount for <span class="cn">your club's</span> members plus $500 for <span class="cn2">your club</span> with every booking. Two quick steps; we email your ready-to-print flyer and email graphic once they're set up.</p>
</div></header>
<main class="wrap">
${error ? `<p class="bad" role="alert" style="margin-top:1.4rem">${esc(error)}</p>` : ""}
<form method="POST" action="/api/club-signup" id="reg">
  <p style="display:none"><label>Leave blank <input name="bot-field"></label></p>
  <div class="step"><p class="label">Step 1</p><h2>Your club and you</h2>
    <div class="row short">
      ${f("club_name", "Club name", "text", 'required maxlength="120" autocomplete="organization"')}
      <div class="field"><label class="label" for="short">Short name</label>
        <div class="prefix"><input type="text" id="short" name="short" value="${esc(v.short)}" required minlength="3" maxlength="6" pattern="[A-Za-z0-9]{3,6}" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase"><span>${CODE_SUFFIX}</span></div></div>
    </div>
    <p class="hint" id="short-msg" style="margin:-.5rem 0 1rem">Short name: 3–6 letters or numbers, e.g. ABQE. Your members' code becomes ABQE${CODE_SUFFIX}.</p>
    ${f("website", "Club website", "text", 'required maxlength="200" autocomplete="url" placeholder="yourclub.com"')}
    <div class="row">
      ${f("contact_name", "Your name", "text", 'required maxlength="120" autocomplete="name"')}
      ${f("contact_title", "Your title at the club", "text", 'required maxlength="120" autocomplete="organization-title"')}
    </div>
    <div class="row">
      ${f("email", "Your email", "email", 'required maxlength="200" autocomplete="email"')}
      ${f("phone", "Phone", "tel", 'required maxlength="40" autocomplete="tel"')}
    </div>
  </div>
  <div class="step"><p class="label">Step 2</p><h2>Agree to the referral terms</h2>
    <p>An exclusive $500 discount for <span class="cn">your club's</span> members plus $500 for <span class="cn2">your club</span> with every booking. We pay the club within 30 days after the trip ends and handle every booking and payment.</p>
    <p>Your code is for members only: share it inside your club, in emails to your members and on password-protected member pages, never anywhere the public can see it.</p>
    <p><a href="${TERMS_URL}" target="_blank" rel="noopener">Read the Club Referral Agreement</a> (version ${TERMS_VERSION}).</p>
    <label class="check"><input type="checkbox" name="agree" value="yes" required><span>I'm authorized to act for this club, and the club agrees to the Club Referral Agreement.</span></label></div>
  <p style="margin:2rem 0 3rem"><button class="btn dark" type="submit" ${open ? "" : "disabled"}>Register my Club</button></p>
</form>
<script>
(function(){
  var n=document.getElementById('club_name');
  function nm(){var t=n.value.trim();document.querySelectorAll('.cn').forEach(function(e){e.textContent=t||"your club's"});document.querySelectorAll('.cn2').forEach(function(e){e.textContent=t||'your club'})}
  n.addEventListener('input',nm);nm();
  var s=document.getElementById('short'),m=document.getElementById('short-msg'),tm;
  function check(){var v=s.value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(!v)return;
    fetch('/api/club-check?kind=code&value='+encodeURIComponent(v)).then(function(r){return r.json()}).then(function(j){
      m.className='hint '+(j.ok?'ok':'bad');m.textContent=j.ok?(j.value+' is available.'):j.message;}).catch(function(){})}
  s.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(check,350)});
})();
</script>
</main>${FOOT}`;
  return shell("Register your club | Route 66 Pickleball Tour", body, { noindex: true });
}

export function registeredPage(clubName = "Your club", email = "", heldState?: string) {
  if (heldState) {
    return shell("You're registered | Route 66 Pickleball Tour", `<header class="hero"><div class="wrap">
  <span class="script">You're in!</span>
  <h1>${esc(clubName)} is registered.</h1>
  <p>We've reserved your members' code. We're finishing our ${esc(heldState)} travel-seller registration, and as soon as it clears we'll switch your code on and email your ready-to-print flyer and email graphic${email ? ` to ${esc(email)}` : ""}.</p>
  <p>Questions? Call or text 1-888-774-DINK.</p>
  <p><a class="btn" href="${SITE}/">See the tour</a></p></div></header>${FOOT}`, { noindex: true });
  }
  return shell("You're registered | Route 66 Pickleball Tour", `<header class="hero"><div class="wrap">
  <span class="script">You're in!</span>
  <h1>${esc(clubName)} is registered.</h1>
  <p>We're setting up your members' code now. Your ready-to-print flyer and email graphic, with your members' code on them, will arrive by email${email ? ` at ${esc(email)}` : ""}, usually within a business day.</p>
  <p>Questions? Call or text 1-888-774-DINK.</p>
  <p><a class="btn" href="${SITE}/">See the tour</a></p></div></header>${FOOT}`, { noindex: true });
}
