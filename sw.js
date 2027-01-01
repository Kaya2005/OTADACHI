self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '⚔️ OTAWORLD', {
    body: d.body || 'Nouvelle alerte dans le royaume',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [150, 80, 150],
    data: { lien: d.lien || '/pages/notifications.html' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const lien = (e.notification.data && e.notification.data.lien) || '/pages/notifications.html';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.navigate(lien); return c.focus(); } }
    return clients.openWindow(lien);
  }));
});
// Application : toujours la version en ligne, avec un message si Internet est coupé
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#121214;color:#f1ece1;font-family:sans-serif;text-align:center;padding:30vh 20px"><h1>Otaworld</h1><p>Pas de connexion Internet.</p><button onclick="location.reload()">Réessayer</button>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
