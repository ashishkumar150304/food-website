"use strict";

const CACHE_NAME = "shaundik-shell-v10";
const APP_SHELL = [
    "/",
    "/index.html",
    "/home.html",
    "/profile.html",
    "/styles.css",
    "/account-nav.js",
    "/profile.js",
    "/store.js",
    "/auth.js",
    "/track-order.js",
    "/manifest.json",
    "/icons/shaundik.svg",
    "/login.html",
    "/signup.html",
    "/track-order.html",
    "/partner.html",
    "/partner.css",
    "/partner.js"
];

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(
            keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        ))
    );
    self.clients.claim();
});

self.addEventListener("fetch", (event) => {
    const requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin || requestUrl.pathname.startsWith("/api/")) return;

    if (event.request.mode === "navigate") {
        event.respondWith(
            fetch(event.request).catch(async () => {
                const cachedPage = await caches.match(event.request);
                return cachedPage || caches.match("/");
            })
        );
        return;
    }

    if (event.request.method === "GET") {
        event.respondWith(
            caches.match(event.request).then((cachedResponse) =>
                cachedResponse || fetch(event.request).then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                    }
                    return response;
                })
            )
        );
    }
});
