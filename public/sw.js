const CACHE_NAME = 'mailbrief-v1.0.1';
const STATIC_CACHE_URLS = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.svg',
  '/icons/icon-512x512.svg'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('MailBrief Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('MailBrief Service Worker: Caching static assets');
        return cache.addAll(STATIC_CACHE_URLS);
      })
      .then(() => {
        console.log('MailBrief Service Worker: Installation complete');
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('MailBrief Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('MailBrief Service Worker: Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('MailBrief Service Worker: Activation complete');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip chrome-extension and other non-http requests
  if (!event.request.url.startsWith('http')) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // Return cached version if available
        if (cachedResponse) {
          console.log('MailBrief Service Worker: Serving from cache:', event.request.url);
          return cachedResponse;
        }

        // Otherwise fetch from network
        console.log('MailBrief Service Worker: Fetching from network:', event.request.url);
        return fetch(event.request)
          .then((response) => {
            // Check if we received a valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone the response as it's a stream
            const responseToCache = response.clone();

            // Cache successful responses
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return response;
          })
          .catch((error) => {
            console.log('MailBrief Service Worker: Network fetch failed:', error);
            
            // Return offline page for navigation requests
            if (event.request.destination === 'document') {
              return caches.match('/');
            }
            
            throw error;
          });
      })
  );
});

// Push notification event
self.addEventListener('push', (event) => {
  console.log('MailBrief Service Worker: Push notification received');
  
  let options = {
    body: 'You have new important emails to review',
    icon: '/icons/icon-192x192.svg',
    badge: '/icons/icon-32x32.svg',
    tag: 'mailbrief-notification',
    data: {
      url: '/'
    },
    actions: [
      {
        action: 'play',
        title: 'Play Brief',
        icon: '/icons/icon-32x32.svg'
      },
      {
        action: 'dismiss',
        title: 'Dismiss',
        icon: '/icons/icon-32x32.svg'
      }
    ],
    requireInteraction: true,
    silent: false,
    vibrate: [200, 100, 200]
  };

  // Parse push payload if available
  if (event.data) {
    try {
      const payload = event.data.json();
      options = {
        ...options,
        ...payload
      };
    } catch (e) {
      console.log('MailBrief Service Worker: Error parsing push payload:', e);
    }
  }

  event.waitUntil(
    self.registration.showNotification('MailBrief - Daily Email Summary', options)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('MailBrief Service Worker: Notification clicked');
  
  event.notification.close();

  const action = event.action;
  const url = event.notification.data?.url || '/';

  if (action === 'play') {
    // Handle play action
    event.waitUntil(
      clients.openWindow(url + '?action=play')
    );
  } else if (action === 'dismiss') {
    // Handle dismiss action
    console.log('MailBrief Service Worker: Notification dismissed');
  } else {
    // Default action - open app
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true })
        .then((clientList) => {
          // Focus existing window if available
          for (const client of clientList) {
            if (client.url === url && 'focus' in client) {
              return client.focus();
            }
          }
          
          // Open new window
          if (clients.openWindow) {
            return clients.openWindow(url);
          }
        })
    );
  }
});

// Background sync event for offline email fetching
self.addEventListener('sync', (event) => {
  console.log('MailBrief Service Worker: Background sync triggered');
  
  if (event.tag === 'email-sync') {
    event.waitUntil(
      // Attempt to sync emails when back online
      fetch('/api/sync-emails', {
        method: 'POST'
      })
      .then((response) => {
        console.log('MailBrief Service Worker: Email sync completed');
        return response;
      })
      .catch((error) => {
        console.log('MailBrief Service Worker: Email sync failed:', error);
        throw error;
      })
    );
  }
});

// Message event for communication with main thread
self.addEventListener('message', (event) => {
  console.log('MailBrief Service Worker: Message received:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});
