/* Sticky shield logo and top-nav buttons on every page (Mike, 21 Dec 2026).
   Copies the page's own logo and buttons into a slim bar that takes over the moment the originals reach the top of the
   screen. Sits under the launch offer banner (its height is --lo-h) and sets --sn-h so in-page jumps and other sticky
   blocks clear it. */
(function () {
  function mount() {
    var nav = document.querySelector('.topnav'), logo = nav && nav.querySelector('.brand'), ctas = nav && nav.querySelector('.nav-ctas');
    if (!logo || !ctas || document.getElementById('sticky-nav')) return;
    var css = document.createElement('style');
    css.textContent =
      '#sticky-nav{position:fixed;left:0;right:0;top:var(--lo-h,0px);z-index:900;visibility:hidden;background:#F5DFA9 url(/assets/kimp/parchment-tile.webp) center top/100% auto;box-shadow:0 3px 10px rgba(90,50,10,.28)}' +
      '#sticky-nav.on{visibility:visible}.topnav.sn-on>.brand,.topnav.sn-on>.nav-ctas{visibility:hidden}' +
      '#sticky-nav .topnav{padding-top:8px;padding-bottom:8px;justify-content:space-between}' +
      '#sticky-nav .brand img{width:auto;height:52px}' +
      '@media (max-width:760px){#sticky-nav .brand img{height:44px}}' +
      '@media print{#sticky-nav{display:none}}' +
      'html{scroll-padding-top:calc(var(--lo-h,0px) + var(--sn-h,0px))!important}' +
      'html body .gblock,html body .host-photo,html body .rally-layout .gform-card{top:calc(var(--lo-h,0px) + var(--sn-h,0px) + 16px)!important}';
    document.head.appendChild(css);
    var bar = document.createElement('div'), row = document.createElement('div');
    bar.id = 'sticky-nav';
    row.className = 'topnav';
    row.appendChild(logo.cloneNode(true));
    row.appendChild(ctas.cloneNode(true));
    bar.appendChild(row);
    nav.insertAdjacentElement('afterend', bar);
    var root = document.documentElement, queued = false;
    function size() { root.style.setProperty('--sn-h', bar.offsetHeight + 'px'); check(); }
    function check() {
      queued = false;
      var mine = row.querySelector('.nav-ctas').getBoundingClientRect().top;
      var on = ctas.getBoundingClientRect().top <= mine;
      bar.classList.toggle('on', on); nav.classList.toggle('sn-on', on);
    }
    function soon() { if (!queued) { queued = true; requestAnimationFrame(check); } }
    window.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', size);
    window.addEventListener('load', size);
    size();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
