# Clearing Cache & Service Worker Guide

This document describes how the service worker cache is managed in **Sharp Sharp Wins** and how to manually or programmatically clear it.

---

## 1. Automated Cache Invalidation

1. **Development Environment**:
   - In development mode (`process.env.NODE_ENV !== 'production'`), `registerServiceWorker()` automatically:
     - Unregisters any active service workers.
     - Deletes all stored caches across `caches.keys()`.
   - This ensures you never experience stale JavaScript or assets while developing locally.

2. **Versioned Cache Invalidation**:
   - The service worker uses a versioned cache identifier (`ssw-assets-v2` in `public/sw.js`).
   - When a new service worker activates, it deletes all existing caches whose key does not match `CACHE_NAME`.

3. **Strict Network Bypass**:
   - The service worker **never** caches `/api/**`, `/session`, `/score`, `/play-count`, `/pass`, or any authentication state. All operational gameplay state and validation requests bypass the cache directly to the network.

---

## 2. Manual Cache Clearing (Browser DevTools)

### Google Chrome & Android Chrome
1. Press `F12` or `Ctrl+Shift+I` (on Android, inspect via `chrome://inspect`).
2. Navigate to the **Application** tab.
3. In the left panel, click **Storage**.
4. Check **Unregister service workers** and **Cache storage**.
5. Click **Clear site data**.
6. Refresh the page (`Ctrl+F5` or `Shift+F5`).

### Safari / iOS Mobile
1. Open device **Settings** > **Safari** > **Advanced** > **Website Data**.
2. Search for your domain or `localhost`.
3. Tap **Delete** or clear history and website data.

---

## 3. Programmatic Cache Clearing (JavaScript Console)

Run the following snippet in the browser console:

```javascript
// Unregister all service workers
navigator.serviceWorker.getRegistrations().then((registrations) => {
  for (const registration of registrations) {
    registration.unregister();
  }
});

// Delete all cache storage buckets
caches.keys().then((keys) => {
  return Promise.all(keys.map((key) => caches.delete(key)));
}).then(() => {
  console.log('All caches successfully cleared.');
  window.location.reload();
});
```

