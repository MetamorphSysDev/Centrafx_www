const SW_URL = '/sw.js';

export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !window.isSecureContext) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(SW_URL, { scope: '/', updateViaCache: 'none' }).catch((error) => {
      console.warn('Service worker registration failed', error?.message);
    });
  });
}
