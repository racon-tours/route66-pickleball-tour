/* Counts clicks on the site's buttons (Mike, 24 Dec 2026: yes to counting each one, comparing after two weeks and dropping what
   nobody uses). Sends the GA4 event "cta_click" with GA4's own Link ID, Link text and Link URL fields, so nothing has to be set up
   in Analytics: Reports > filter event name = cta_click, then break down by Link ID and page. About 7 Jan 2027 is the first comparison.
   A button's name is its data-cta; one without gets the name of its section plus its words. No personal details are sent.
   Counts on the live site only, so test copies stay out of the numbers. */
(function () {
  var GA_ID = 'G-BMTT523N8F';
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('[data-cta],a.btn,a.pill,button.btn,a[href$="#on-the-road"],a[href$="#info-session"]');
    if (!el) return;
    var name = el.getAttribute('data-cta');
    if (!name) {
      var box = el.closest('section,header,nav,main,footer');
      name = slug((box && (box.id || String(box.className).split(' ')[0])) || 'page') + '-' + slug(el.textContent);
    }
    if (el.closest('#sticky-nav')) name = 'sticky-' + name;
    window.pdtLastCta = name;
    if (!/^(www\.)?route66pickleballtour\.com$/i.test(location.hostname)) return;
    window.dataLayer = window.dataLayer || [];
    (function () { window.dataLayer.push(arguments); })('event', 'cta_click', {
      send_to: GA_ID, link_id: name.slice(0, 100), link_text: el.textContent.trim().slice(0, 100), link_url: el.href || '', transport_type: 'beacon'
    });
  }, true);
})();
