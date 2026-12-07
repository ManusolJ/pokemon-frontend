// Cloudflare Web Analytics: cookieless page-view counts and Core Web Vitals, no personal data.
// Loaded only on the production host, so local and preview builds don't count as visits.
// The beacon follows in-app route changes on its own ("spa": true).
(function () {
  if (location.hostname !== 'pokemon-team-builder.com') {
    return;
  }
  var beacon = document.createElement('script');
  beacon.defer = true;
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.setAttribute(
    'data-cf-beacon',
    '{"token": "0b033121edcf48ebb52bb732b2faa87f", "spa": true}',
  );
  document.head.appendChild(beacon);
})();
