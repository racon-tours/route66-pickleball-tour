/* Pricing and availability pop-up. Mike's plan of 21 Dec 2026 (Trello, Big Rocks): headline "Get current pricing and
   availability sent to your inbox right now.", no subtitle; double opt-in. It posts to /api/waitlist (kind=availability);
   MailerLite then sends one short email whose "Tour Prices & Availability" button opens /availability and confirms the
   reader into Postcards from the Kitchen. No prices or dates are in this file or in that email.

   "Email me prices and dates" buttons (Mike, 24 Dec 2026: yes): any link with data-avail-open opens the same form, on every page that
   loads this file, even after the pop-up was closed or already used. Without JavaScript the link goes to /availability.

   SWITCH: LIVE = false keeps it off for visitors. While off it shows only on a link ending ?avail=preview.
   Turn it on by setting LIVE = true (and turning on the MailerLite automation for the pop-up email). */
(function () {
  var LIVE = true;
  var DELAY_MS = 10000;          // never more than 10 seconds after load (Mike, 23 Dec 2026); sooner at 55% down the page, or (desktop) heading for the tab bar
  var SNOOZE_DAYS = 7;           // after a close
  var preview = /[?&]avail=preview\b/.test(location.search);
  if (!LIVE && !preview) return;
  var KEY = 'pdt-avail-popup';
  function remember(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function used() { try { return !!JSON.parse(localStorage.getItem(KEY) || '{}').done; } catch (e) { return false; } }
  var shown = false;
  // Someone who asked for the Zoom info session is left alone: the pop-up used to cover the sign-up form they had just asked for.
  // True once they follow any info-session link, arrive on #info-session, or open the Zoom form.
  var zoom = false;
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('a[href$="#info-session"],[data-pdt-webinar]')) zoom = true;
  }, true);
  function wantsZoom() { return zoom || location.hash === '#info-session' || !!document.querySelector('.pdt-wbw-form'); }
  function auto() { if (!shown && !wantsZoom()) show('auto'); }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-avail-open]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    try { a.focus(); } catch (err) {}
    show('button');
  });

  function show(trigger) {
    if (document.getElementById('avail-pop')) return;
    shown = true;
    var opener = document.activeElement;
    var css = document.createElement('style');
    css.textContent =
      '#avail-pop{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(28,28,30,.55)}' +
      '#avail-pop .ap-card{position:relative;max-width:460px;width:100%;background:#FEEFD0;border:3px solid #F0B478;border-radius:24px;padding:30px 26px 24px;' +
        'box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:"Atkinson Hyperlegible Next",system-ui,sans-serif;color:#2E2925;text-align:center}' +
      '#avail-pop .ap-eyebrow{display:inline-block;font-family:"Barlow Condensed",sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.12em;font-size:15px;' +
        'background:#E7FB20;color:#04421D;border-radius:999px;padding:3px 14px;margin-bottom:10px}' +
      '#avail-pop h2{font-family:"Passion One","Arial Black",sans-serif;font-weight:700;color:#D40000;font-size:30px;line-height:1.08;margin:0 0 10px}' +
      '#avail-pop p{font-size:16px;line-height:1.5;margin:0 0 16px}' +
      '#avail-pop label{position:absolute;left:-9999px}' +
      '#avail-pop input[type=email]{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:14px;border:2px solid #F0B478;border-radius:12px;background:#fff}' +
      '#avail-pop button[type=submit]{margin-top:12px;width:100%;background:#0135A4;color:#fff;border:0;border-radius:40px;padding:15px;cursor:pointer;' +
        'font-family:"Barlow Condensed",sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:19px}' +
      '#avail-pop .ap-fine{font-size:13px;opacity:.8;margin:12px 0 0}' +
      '#avail-pop .ap-x{position:absolute;right:10px;top:8px;background:none;border:0;font-size:30px;line-height:1;color:#2E2925;cursor:pointer;padding:6px 10px}' +
      '@media (max-width:420px){#avail-pop h2{font-size:25px}#avail-pop .ap-card{padding:26px 18px 20px}}';
    document.head.appendChild(css);
    var club = ''; try { club = sessionStorage.getItem('club_code') || ''; } catch (e) {}
    var wrap = document.createElement('div');
    wrap.id = 'avail-pop';
    wrap.innerHTML =
      '<div class="ap-card" role="dialog" aria-modal="true" aria-labelledby="ap-h">' +
        '<button type="button" class="ap-x" aria-label="Close">&times;</button>' +
        '<span class="ap-eyebrow">2027 departures</span>' +
        '<h2 id="ap-h">Get current pricing and availability sent to your inbox right now.</h2>' +
        '<form method="POST" action="/api/waitlist" data-lead="availability-popup">' +
          '<input type="hidden" name="kind" value="availability">' +
          '<input type="hidden" name="club" value="' + club.replace(/[^A-Z0-9]/gi, '').slice(0, 20) + '">' +
          '<p style="display:none"><label>Don\'t fill this out: <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>' +
          '<label for="ap-email">Your email</label>' +
          '<input id="ap-email" name="email" type="email" autocomplete="email" placeholder="Your email" required>' +
          '<button type="submit">Send it to me</button>' +
        '</form>' +
        '<p class="ap-fine">Unsubscribe anytime. <a href="https://pickle.tours/privacy" style="color:inherit">Privacy</a></p>' +
      '</div>';
    document.body.appendChild(wrap);
    var last = opener;
    var input = wrap.querySelector('#ap-email');
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 50);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'avail_popup_view', trigger: trigger || 'auto' });

    function close() {
      wrap.remove();
      document.removeEventListener('keydown', onKey);
      if (!preview && !used()) remember({ until: Date.now() + SNOOZE_DAYS * 864e5 });
      try { if (last && last.focus) last.focus(); } catch (e) {}
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {   // keep focus inside the dialog
        var f = wrap.querySelectorAll('button, input:not([type=hidden]):not([tabindex="-1"]), a');
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    wrap.querySelector('.ap-x').addEventListener('click', close);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('form').addEventListener('submit', function () {
      window.dataLayer.push({ event: 'generate_lead', lead_source: 'availability-popup' });
      if (!preview) remember({ done: 1 });
      var b = wrap.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Reading today\u2019s seats\u2026';
    });
  }

  // The pop-up by itself: where and when it may show. Unchanged; the buttons above don't go through these.
  if (/^\/(clubs?|join|rally|club-preview|info-session|thanks|confirmed)(\/|\.html|$)/i.test(location.pathname)) return;
  // Never on /availability: that page shows the prices itself (Mike, 23 Dec 2026; reverses 21 Dec).
  var onAvail = /^\/availability(\.html)?\/?$/i.test(location.pathname);
  if (onAvail) return;
  if (/[?&]utm_medium=email\b/i.test(location.search)) return;   // came from one of our emails
  try {
    var st = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (!preview && (st.done || (st.until && Date.now() < st.until))) return;
  } catch (e) {}

  function arm() {
    if (preview) { setTimeout(auto, 1500); return; }
    setTimeout(auto, DELAY_MS);
    window.addEventListener('scroll', function onScroll() {
      var h = document.documentElement;
      if ((h.scrollTop + window.innerHeight) / h.scrollHeight >= 0.55) { window.removeEventListener('scroll', onScroll); auto(); }
    }, { passive: true });
    if (window.matchMedia && window.matchMedia('(pointer:fine)').matches) {
      document.addEventListener('mouseout', function (e) { if (!e.relatedTarget && e.clientY <= 0) auto(); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arm); else arm();
})();
