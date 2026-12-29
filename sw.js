self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '⚔️ OTAWORLD', {
    body: d.body || 'Nouvelle alerte dans le royaume',
    icon: '/assets/races/dragon.jpg',
    badge: '/assets/races/dragon.jpg',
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