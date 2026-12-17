/* Launch offer banner (Mike, 17 Dec 2026): code ZEROZERO2, $250 off per person,
   set up in WeTravel as a global code valid Dec 17-31, 2026.
   Hides itself from midnight Central on Jan 1, 2027. No tour prices here (WeTravel is the price source). */
(function () {
  var END = Date.parse('2027-01-01T06:00:00Z'); // 12:00 AM Central, Jan 1 2027
  if (Date.now() >= END) return;
  // Not on the groups or club pages (Mike, 17 Dec 2026): clubs and groups keep their own discounts.
  if (/^\/(groups|clubs?|join|rally)(\/|\.html|$)/i.test(location.pathname)) return;
  try { if (sessionStorage.getItem('pdt-launch-offer-closed') === '1') return; } catch (e) {}
  var CODE = 'ZEROZERO2';
  function mount() {
    if (document.getElementById('launch-offer')) return;
    var css = document.createElement('style');
    css.textContent =
      '#launch-offer{background:#E7FB20;color:#04421D;font-family:"Atkinson Hyperlegible Next",system-ui,sans-serif;font-size:16px;line-height:1.35;text-align:center;padding:10px 44px;position:relative;z-index:50}' +
      '#launch-offer b{font-weight:700}' +
      '#launch-offer .lo-code{font-family:inherit;font-size:inherit;font-weight:700;letter-spacing:.04em;background:#04421D;color:#E7FB20;border:0;border-radius:4px;padding:2px 8px;cursor:pointer}' +
      '#launch-offer a{color:#04421D;font-weight:700;text-decoration:underline;white-space:nowrap}' +
      '#launch-offer .lo-x{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:0;color:#04421D;font-size:22px;line-height:1;cursor:pointer;padding:6px}' +
      '#launch-offer .lo-note{display:block;font-size:13px;opacity:.85;margin-top:2px}' +
      '@media (max-width:600px){#launch-offer{font-size:14px;padding:8px 36px}}';
    document.head.appendChild(css);
    var bar = document.createElement('div');
    bar.id = 'launch-offer';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Launch offer');
    bar.innerHTML =
      '<b>Launch offer:</b> $250 off per person with code ' +
      '<button type="button" class="lo-code" title="Copy code">' + CODE + '</button> ' +
      'at checkout. Book by Dec 31. <a href="/#book" data-cta="launch-offer">Pick your dates</a>' +
      '<span class="lo-note">Comes off your balance, not the $500 deposit. One code per booking.</span>' +
      '<button type="button" class="lo-x" aria-label="Close launch offer">&times;</button>';
    document.body.insertBefore(bar, document.body.firstChild);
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
      try { sessionStorage.setItem('pdt-launch-offer-closed', '1'); } catch (e) {}
    });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
