/* Meta Pixel for Facebook/Instagram ads (Mike, 19 Dec 2026).
 * Dataset "Route 66 Pickleball Tour" in the Pickle Dot Tours business portfolio, connected to the
 * Pickle Dot Tours ad account. Counts a PageView on every page, a Lead when a signup lands on
 * /thanks (CompleteRegistration for the pricing pop-up; nothing on the ?status=error fallback), and WeTravel checkout events (below). Runs only on the live domain, so Netlify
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
    // The pricing pop-up (Postcards from the Kitchen) is CompleteRegistration, the event the Meta campaign optimizes
    // for (Mike, 21 Dec 2026: pop-up sign-ups, not On the Road). Every other sign-up stays a Lead.
    if (/[?&]for=availability\b/.test(location.search)) {
      fbq('track', 'CompleteRegistration', { content_name: 'Postcards from the Kitchen pop-up' });
    } else {
      fbq('track', 'Lead', { content_name: 'Route 66 Waitlist' });
    }
  }

  // WeTravel pop-up checkout (19 Dec 2026). The embedded "Book Now" checkout tells the page what happens
  // in it (same messages assets/wetravel-ga4.js sends to GA4). A confirmed booking becomes a Meta Purchase
  // with its value, a Book Now click an InitiateCheckout, an inquiry a Contact. The booking's order id is
  // the Purchase eventID, so a later server-side copy (Conversions API, from WeTravel webhooks) can be
  // de-duplicated by Meta. Bookings made on book.pickle.tours from a direct link never pass through here.
  function fromWeTravel(origin) {
    try {
      var host = new URL(origin).hostname;
      return host === 'wetravel.com' || /\.wetravel\.com$/.test(host);
    } catch (err) { return false; }
  }
  function firstTime(id) {
    if (!id) return true;
    var key = 'wt_meta_' + id;
    try {
      if (sessionStorage.getItem(key)) return false;
      sessionStorage.setItem(key, '1');
    } catch (err) { /* private mode: count it */ }
    return true;
  }
  window.addEventListener('message', function (e) {
    if (!fromWeTravel(e.origin)) return;
    var d = e.data;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (err) { return; } }
    if (!d || typeof d !== 'object') return;

    if (d.type === 'bookingConfirmed') {
      var orderId = String(d.order_id || '');
      if (!firstTime(orderId)) return;
      fbq('track', 'Purchase', {
        value: Number(d.total_amount) || 0,
        currency: d.currency || 'USD',
        content_ids: [String(d.trip_uuid || '')],
        content_name: d.trip_title,
        content_type: 'product'
      }, orderId ? { eventID: 'wt-' + orderId } : undefined);
    } else if (d.type === 'bookNowClicked') {
      fbq('track', 'InitiateCheckout', { content_name: d.trip_title });
    } else if (d.type === 'inquirySent') {
      fbq('track', 'Contact', { content_name: d.trip_name || d.event_category });
    }
  });
})();
