/**
 * PWA Service Worker Registration & Development Cache Cleanser
 */

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  if (process.env.NODE_ENV === 'production') {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .catch(() => {
          // Registration failure fallback
        });
    });
  } else {
    // In development, unregister any existing service worker and clear its caches on page load
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          for (const registration of registrations) {
            registration.unregister().catch(() => {});
          }
        })
        .catch(() => {});

      if ('caches' in window) {
        caches
          .keys()
          .then((names) => {
            for (const name of names) {
              caches.delete(name).catch(() => {});
            }
          })
          .catch(() => {});
      }
    });
  }
}
