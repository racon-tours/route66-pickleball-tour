/* Meta Pixel for Facebook/Instagram ads (Mike, 19 Dec 2026).
 * Dataset "Route 66 Pickleball Tour" in the Pickle Dot Tours business portfolio, connected to the
 * Pickle Dot Tours ad account. Counts a PageView on every page and a Lead when a waitlist signup
 * lands on /thanks (not the ?status=error fallback). Runs only on the live domain, so Netlify
 * deploy previews and local checks don't send test traffic to Meta.
 * Loaded from the Google Tag Manager block in index.html, which tools/build_pages.py copies into
 * the built pages and netlify/lib/site-shell.mts. */
(function () {
  var PIXEL_ID = '29652112897751379';
  var h = location.hostname;
  if (h !== 'route66pickleballtour.com' && h !== 'www.route66pickleballtour.com') return;

  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
    n.queue = []; t = b.createElement(e); t.async = !0;
    t.src = v; s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');

  // Waitlist signup completed: the waitlist function redirects to /thanks (or /thanks.html).
  if (/^\/thanks(\.html)?\/?$/.test(location.pathname) && !/[?&]status=error/.test(location.search)) {
    fbq('track', 'Lead', { content_name: 'Route 66 Waitlist' });
  }
})();
