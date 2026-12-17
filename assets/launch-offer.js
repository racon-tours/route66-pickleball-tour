/* Launch offer banner (Mike, 17 Dec 2026): code ZEROZERO2, $250 off per person,
   set up in WeTravel as a global code valid Dec 17-31, 2026.
   Hides itself from midnight Central on Jan 1, 2027. No tour prices here (WeTravel is the price source). */
(function () {
  var END = Date.parse('2027-01-01T06:00:00Z'); // 12:00 AM Central, Jan 1 2027
  if (Date.now() >= END) return;
  // Not on club or rally pages (Mike, 17 Dec 2026). Groups page shows it again (Mike, 17 Dec 2026, 9:45 AM).
  if (/^\/(clubs?|join|rally)(\/|\.html|$)/i.test(location.pathname)) return;
  try { if (sessionStorage.getItem('pdt-launch-offer-closed') === '1') return; } catch (e) {}
  var CODE = 'ZEROZERO2';
  function mount() {
    if (document.getElementById('launch-offer')) return;
    var css = document.createElement('style');
    css.textContent =
      '#launch-offer{background:#E7FB20;color:#04421D;font-family:"Atkinson Hyperlegible Next",system-ui,sans-serif;font-size:16px;line-height:1.35;text-align:center;padding:10px 44px;position:-webkit-sticky;position:sticky;top:0;z-index:1000;box-shadow:0 2px 6px rgba(0,0,0,.15)}' +
      '.gblock{top:calc(var(--lo-h,0px) + 24px)!important}.host-photo{top:calc(var(--lo-h,72px) + 24px)!important}' +
      '#launch-offer b{font-weight:700}' +
      '#launch-offer .lo-code{margin:3px 0;font-family:inherit;font-size:inherit;font-weight:700;letter-spacing:.04em;background:#04421D;color:#E7FB20;border:0;border-radius:4px;padding:2px 8px;cursor:pointer}' +
      '#launch-offer a{color:#04421D;font-weight:700;text-decoration:underline;white-space:nowrap}' +
      '#launch-offer .lo-x{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:0;color:#04421D;font-size:22px;line-height:1;cursor:pointer;padding:6px}' +
      '@media (max-width:600px){#launch-offer{font-size:14px;padding:8px 36px}}';
    document.head.appendChild(css);
    var bar = document.createElement('div');
    bar.id = 'launch-offer';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Launch offer');
    bar.innerHTML =
      '<b>One-time Launch Offer!</b><br>$250 off per person with code<br>' +
      '<button type="button" class="lo-code" title="Copy code">' + CODE + '</button><br>' +
      'Book by Dec 31.' +
      '<button type="button" class="lo-x" aria-label="Close launch offer">&times;</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    // Sticky (Mike, 17 Dec 2026): keep in-page jumps (#book, #faq) from landing under the banner.
    var root = document.documentElement;
    function pad() { if (bar.isConnected) { root.style.scrollPaddingTop = bar.offsetHeight + 'px'; root.style.setProperty('--lo-h', bar.offsetHeight + 'px'); } }
    pad();
    window.addEventListener('resize', pad);
    window.addEventListener('load', pad);
    var codeBtn = bar.querySelector('.lo-code');
    codeBtn.addEventListener('click', function () {
      try {
        navigator.clipboard.writeText(CODE).then(function () {
          codeBtn.textContent = 'Copied!';
          setTimeout(function () { codeBtn.textContent = CODE; }, 1500);
        });
      } catch (e) {}
    });
    bar.querySelector('.lo-x').addEventListener('click', function () {
      bar.remove();
      root.style.scrollPaddingTop = ''; root.style.removeProperty('--lo-h');
      try { sessionStorage.setItem('pdt-launch-offer-closed', '1'); } catch (e) {}
    });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
