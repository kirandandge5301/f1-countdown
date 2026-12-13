/**
 * Starts the service worker on the built site (src/sw/sw.js): it lets the installed app open
 * without a connection and shows notifications. Not while developing, where it would keep old
 * files between edits.
 *
 * Off switch: building with VITE_SERVICE_WORKER=off removes it (and its kept files) from every
 * visitor's browser on their next visit, if it ever misbehaves.
 */
export function startServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  if (import.meta.env.VITE_SERVICE_WORKER === 'off') {
    void navigator.serviceWorker.getRegistrations().then(list => list.forEach(r => void r.unregister()));
    if ('caches' in window) {
      void caches.keys().then(keys => keys.filter(k => k.startsWith('gp-shell-')).forEach(k => void caches.delete(k)));
    }
    return;
  }

  const register = () => {
    navigator.serviceWorker.register('/sw.js').catch(err => console.warn('Service worker could not start', err));
  };
  // After the page has loaded, so it never competes with the countdown for the network
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
