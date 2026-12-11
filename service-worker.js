
const CACHE_NAME = "charding-v5";

const ARCHIVOS_PRINCIPALES = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",
    "./imagen/icono-192.png",
    "./imagen/icono-512.png"
];

// INSTALACIÓN
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ARCHIVOS_PRINCIPALES))
            .then(() => self.skipWaiting())
    );
});

// ACTIVACIÓN Y LIMPIEZA DE CACHÉS ANTIGUAS
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key => key.startsWith("charding-") && key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// SOLICITUDES
self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // IMÁGENES EXTERNAS
    if (
        request.destination === "image" &&
        url.hostname === "images.unsplash.com"
    ) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(CACHE_NAME);
                const guardada = await cache.match(request);

                if (guardada) return guardada;

                try {
                    const response = await fetch(request);

                    if (response && (response.ok || response.type === "opaque")) {
                        await cache.put(request, response.clone());
                    }

                    return response;

                } catch (error) {
                    return new Response("", {
                        status: 503,
                        statusText: "Imagen no disponible sin conexión"
                    });
                }
            })()
        );

        return;
    }

    // NO INTERCEPTAR OTROS SITIOS
    if (url.origin !== self.location.origin) return;

    // NAVEGACIÓN: PRIORIZAR LA VERSIÓN ACTUAL
    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then(response => response)
                .catch(async () => {
                    return await caches.match("./index.html");
                })
        );

        return;
    }

    // ARCHIVOS LOCALES: RED PRIMERO, CACHÉ COMO RESPALDO
    event.respondWith(
        (async () => {
            try {
                const response = await fetch(request);

                if (response && response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(request, response.clone());
                }

                return response;

            } catch (error) {
                const guardada = await caches.match(request);

                if (guardada) return guardada;

                return new Response(
                    "Contenido no disponible sin conexión.",
                    {
                        status: 503,
                        statusText: "Sin conexión",
                        headers: {
                            "Content-Type": "text/plain; charset=utf-8"
                        }
                    }
                );
            }
        })()
    );
});
