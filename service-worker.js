const CACHE_NAME = 'nfc-kelio-v2';

const urlsToCache = [
    './',
    './index.html',
    './manifest.json',
    './icon-192.png',
    './icon-512.png'
];

// INSTALACIÓN
self.addEventListener('install', event => {

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(urlsToCache))
            .then(() => self.skipWaiting())
    );

});

// ACTIVACIÓN
self.addEventListener('activate', event => {

    event.waitUntil(
        caches.keys().then(keys => {

            return Promise.all(
                keys
                    .filter(key =>
                        key.startsWith('nfc-kelio-') &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            );

        }).then(() => self.clients.claim())
    );

});

// GESTIÓN DE PETICIONES
self.addEventListener('fetch', event => {

    if (event.request.method !== 'GET') {
        return;
    }

    const url = new URL(event.request.url);

    // Solo gestionar recursos de nuestra aplicación
    if (
        url.origin !== self.location.origin ||
        !url.pathname.startsWith('/TarjetaKelio/')
    ) {
        return;
    }

    // HTML: intentar siempre obtener la última versión
    if (event.request.mode === 'navigate') {

        event.respondWith(
            fetch(event.request)
                .then(response => {

                    if (response.ok) {
                        const copy = response.clone();

                        event.waitUntil(
                            caches.open(CACHE_NAME)
                                .then(cache =>
                                    cache.put(event.request, copy)
                                )
                        );
                    }

                    return response;

                })
                .catch(() =>
                    caches.match(event.request)
                        .then(response =>
                            response || caches.match('./index.html')
                        )
                )
        );

        return;
    }

    // Resto de archivos: caché primero
    event.respondWith(
        caches.match(event.request)
            .then(response =>
                response || fetch(event.request)
            )
    );

});
