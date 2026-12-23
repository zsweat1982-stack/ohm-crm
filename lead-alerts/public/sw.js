self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.title || 'New job near you', { body: m.body || 'Tap to see it.', tag: m.tag, icon: '/icon-192.png', data: { url: m.url || '/pro' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/pro', location.origin).href;
  e.waitUntil((async () => {
    const open = (await clients.matchAll({ type: 'window' })).find(c => new URL(c.url).pathname === '/pro');
    if (open) { try { await open.navigate(url); return await open.focus(); } catch {} }
    return clients.openWindow(url);
  })());
});
