/* WeTravel booking tracking for GA4 (Mike, 15 Dec 2026).
 * WeTravel's embedded "Book Now" checkout runs in a pop-up frame on our own pages and tells the page what
 * happens in it. This listens for those messages and sends them to our GA4 property, so a booking is
 * credited to the visit (ad, email, club link) that brought the guest in.
 * Needs WeTravel set to "Advanced Web Analytics" (Business Settings > Integrations > Google Analytics),
 * or WeTravel counts the booking a second time. Only embedded buttons are tracked; a plain link that
 * sends the guest to a wetravel.com page is not.
 * GA4 itself loads through Google Tag Manager (GTM-M5XQRL26). gtag() below only queues commands on the
 * shared dataLayer, which that Google tag reads, so no second GA tag and no extra page views. */
(function () {
  var GA_ID = 'G-BMTT523N8F';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  // Only trust messages from WeTravel's own frames.
  function fromWeTravel(origin) {
    try {
      var h = new URL(origin).hostname;
      return h === 'wetravel.com' || /\.wetravel\.com$/.test(h);
    } catch (err) { return false; }
  }

  // A booking is counted once, even if the message repeats or the page is reloaded.
  function firstTime(id) {
    if (!id) return true;
    var key = 'wt_ga4_' + id;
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
      if (!firstTime(String(d.order_id || ''))) return;
      var value = Number(d.total_amount) || 0;
      gtag('event', 'purchase', {
        send_to: GA_ID,
        transaction_id: String(d.order_id || ''),
        value: value,
        currency: d.currency || 'USD',
        items: [{
          affiliation: 'WeTravel',
          item_id: d.trip_uuid,
          item_name: d.trip_title,
          item_category: d.trip_category,
          quantity: 1,
          price: value
        }]
      });
    } else if (d.type === 'bookNowClicked') {
      // GA4's standard "checkout started" event, so it lines up with purchase in GA4's funnel reports.
      gtag('event', 'begin_checkout', {
        send_to: GA_ID,
        event_category: d.source,
        event_label: d.trip_title,
        items: [{ affiliation: 'WeTravel', item_name: d.trip_title, quantity: 1 }]
      });
    } else if (d.type === 'inquirySent') {
      gtag('event', 'trip_inquiry', {
        send_to: GA_ID,
        event_category: d.event_category, // "Trip Inquiry Form" or "Contact Form"
        trip_name: d.trip_name,
        trip_link: d.trip_link
      });
    }
  });
})();
