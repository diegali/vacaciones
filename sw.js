const CACHE = 'vacaciones-v18';
const ARCHIVOS = [
    './',
    './index.html',
    './css/style.css',
    './js/app.js',
    './js/firebase.js',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)));
    self.skipWaiting();
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// Red primero (así siempre ves la última versión); si no hay señal, usa la copia guardada
self.addEventListener('fetch', (e) => {
    const url = new URL(e.request.url);
    const propio = url.origin === self.location.origin;
    const libreriasFirebase = url.hostname === 'www.gstatic.com';
    if (e.request.method !== 'GET' || !(propio || libreriasFirebase)) return;

    e.respondWith(
        fetch(e.request, { cache: 'no-cache' })
            .then(res => {
                const copia = res.clone();
                caches.open(CACHE).then(c => c.put(e.request, copia));
                return res;
            })
            .catch(() => caches.match(e.request))
    );
});