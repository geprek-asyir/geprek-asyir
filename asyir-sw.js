// Service worker khusus aplikasi Peta & Rute (asyir.html).
// Halaman lain di situs ini (web ordering) sengaja TIDAK disentuh.
var CACHE = 'asyir-v2';
var LEAFLET = [
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js'
];
var LOCAL = ['asyir.html', 'asyir-manifest.json', 'asyir-icon-192.png', 'asyir-icon-512.png', 'asyir-icon-maskable-512.png', 'asyir-icon-180.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(LOCAL.concat(LEAFLET).map(function(u){
      return c.add(new Request(u, { cache: 'reload' })).catch(function(){});
    }));
  }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k.indexOf('asyir-') === 0 && k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // asyir.html: coba ambil versi terbaru dulu, kalau offline pakai simpanan
  if (url.origin === location.origin && /\/asyir\.html$/.test(url.pathname)) {
    e.respondWith(
      fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put('asyir.html', copy); });
        return res;
      }).catch(function(){ return caches.match('asyir.html', { ignoreSearch: true }); })
    );
    return;
  }

  // file pendukung milik aplikasi ini + Leaflet: simpanan dulu
  var own = url.origin === location.origin && /\/asyir-(manifest\.json|icon-.*\.png)$/.test(url.pathname);
  var leaflet = url.href.indexOf('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/') === 0;
  if (own || leaflet) {
    e.respondWith(caches.match(req).then(function(hit){
      return hit || fetch(req).then(function(res){
        if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put(req, copy); }); }
        return res;
      });
    }));
  }
  // lainnya (tile peta, index.html, gambar menu, dll.): tidak diintersep
});
