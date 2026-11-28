/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

// Initialize Firebase Cloud Messaging background handler when configured via query or self config
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'INIT_FIREBASE' && event.data.config) {
    if (!firebase.apps.length) {
      firebase.initializeApp(event.data.config);
      const messaging = firebase.messaging();
      messaging.onBackgroundMessage((payload) => {
        const title = payload.notification?.title || 'ASHWATH Fresh Update';
        const options = {
          body: payload.notification?.body || 'Check your latest fruit order update.',
          icon: '/favicon.svg',
          data: payload.data || {},
        };
        self.registration.showNotification(title, options);
      });
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/orders';
  event.waitUntil(clients.openWindow(targetUrl));
});
