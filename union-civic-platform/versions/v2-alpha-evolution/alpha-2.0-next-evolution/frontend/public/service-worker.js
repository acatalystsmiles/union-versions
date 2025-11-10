// Union Civic Platform - Production Service Worker
// Optimized for <3 second load times and 60fps performance

const CACHE_VERSION = 'v3.2.0';
const CACHE_NAMES = {
  static: `ucp-static-${CACHE_VERSION}`,
  api: `ucp-api-${CACHE_VERSION}`,
  images: `ucp-images-${CACHE_VERSION}`,
  fonts: `ucp-fonts-${CACHE_VERSION}`,
  dynamic: `ucp-dynamic-${CACHE_VERSION}`
};

// Cache configuration for different asset types
const CACHE_CONFIG = {
  static: {
    maxEntries: 100,
    maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
    strategy: 'CacheFirst'
  },
  api: {
    maxEntries: 50,
    maxAgeSeconds: 60 * 60 * 24, // 24 hours
    strategy: 'NetworkFirst'
  },
  images: {
    maxEntries: 200,
    maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
    strategy: 'CacheFirst'
  },
  fonts: {
    maxEntries: 30,
    maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
    strategy: 'CacheFirst'
  },
  dynamic: {
    maxEntries: 50,
    maxAgeSeconds: 60 * 60 * 24, // 24 hours
    strategy: 'StaleWhileRevalidate'
  }
};

// Critical resources to precache on install
const PRECACHE_RESOURCES = [
  '/',
  '/manifest.json',
  '/css/critical.css',
  '/js/critical.js',
  '/js/performance.js',
  '/images/logo.svg',
  '/images/icon-192.png',
  '/images/icon-512.png',
  '/offline.html'
];

// Routes that work offline with cached data
const OFFLINE_ROUTES = [
  '/dashboard',
  '/congress-members',
  '/analytics',
  '/3d-visualization'
];

// Performance monitoring
let performanceMetrics = {
  cacheHits: 0,
  cacheMisses: 0,
  networkRequests: 0,
  offlinePageViews: 0,
  backgroundSyncs: 0
};

// ===== SERVICE WORKER INSTALLATION =====

self.addEventListener('install', event => {
  console.log('🔧 Service Worker: Installing v' + CACHE_VERSION);
  
  event.waitUntil(
    Promise.all([
      // Precache critical resources
      caches.open(CACHE_NAMES.static).then(cache => {
        return cache.addAll(PRECACHE_RESOURCES);
      }),
      
      // Initialize IndexedDB for offline data
      initializeOfflineDB(),
      
      // Skip waiting to activate immediately
      self.skipWaiting()
    ])
  );
});

// ===== SERVICE WORKER ACTIVATION =====

self.addEventListener('activate', event => {
  console.log('🚀 Service Worker: Activating v' + CACHE_VERSION);
  
  event.waitUntil(
    Promise.all([
      // Clean up old caches
      cleanupOldCaches(),
      
      // Take control of all open pages
      self.clients.claim(),
      
      // Initialize background sync
      initializeBackgroundSync()
    ])
  );
});

// ===== FETCH EVENT HANDLER =====

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  
  // Skip non-GET requests and chrome-extension requests
  if (request.method !== 'GET' || url.protocol === 'chrome-extension:') {
    return;
  }
  
  // Route requests based on type
  if (isStaticAsset(url)) {
    event.respondWith(handleStaticAsset(request));
  } else if (isAPIRequest(url)) {
    event.respondWith(handleAPIRequest(request));
  } else if (isImageRequest(url)) {
    event.respondWith(handleImageRequest(request));
  } else if (isFontRequest(url)) {
    event.respondWith(handleFontRequest(request));
  } else {
    event.respondWith(handleNavigationRequest(request));
  }
});

// ===== CACHING STRATEGIES =====

async function handleStaticAsset(request) {
  const cache = await caches.open(CACHE_NAMES.static);
  
  // Cache First strategy for static assets
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    performanceMetrics.cacheHits++;
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      // Clone before consuming
      cache.put(request, networkResponse.clone());
    }
    performanceMetrics.cacheMisses++;
    performanceMetrics.networkRequests++;
    return networkResponse;
  } catch (error) {
    performanceMetrics.cacheMisses++;
    throw error;
  }
}

async function handleAPIRequest(request) {
  const cache = await caches.open(CACHE_NAMES.api);
  
  // Network First strategy for API requests
  try {
    const networkResponse = await fetchWithTimeout(request, 5000);
    if (networkResponse.ok) {
      // Cache successful API responses
      cache.put(request, networkResponse.clone());
      
      // Store in IndexedDB for offline access
      if (isImportantAPIData(request.url)) {
        storeOfflineData(request.url, await networkResponse.clone().json());
      }
    }
    performanceMetrics.networkRequests++;
    return networkResponse;
  } catch (error) {
    // Fallback to cache
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      performanceMetrics.cacheHits++;
      return cachedResponse;
    }
    
    // Fallback to offline data
    if (isImportantAPIData(request.url)) {
      const offlineData = await getOfflineData(request.url);
      if (offlineData) {
        return new Response(JSON.stringify(offlineData), {
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    
    performanceMetrics.cacheMisses++;
    throw error;
  }
}

async function handleImageRequest(request) {
  const cache = await caches.open(CACHE_NAMES.images);
  
  // Cache First with WebP optimization
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    performanceMetrics.cacheHits++;
    return cachedResponse;
  }
  
  try {
    // Try to get optimized WebP version if supported
    const optimizedRequest = getOptimizedImageRequest(request);
    const networkResponse = await fetch(optimizedRequest || request);
    
    if (networkResponse.ok) {
      // Cache with size limits
      if (await shouldCacheImage(networkResponse)) {
        cache.put(request, networkResponse.clone());
      }
    }
    performanceMetrics.cacheMisses++;
    performanceMetrics.networkRequests++;
    return networkResponse;
  } catch (error) {
    // Fallback to placeholder image
    const placeholderResponse = await cache.match('/images/placeholder.svg');
    if (placeholderResponse) {
      return placeholderResponse;
    }
    throw error;
  }
}

async function handleFontRequest(request) {
  const cache = await caches.open(CACHE_NAMES.fonts);
  
  // Cache First for fonts (they rarely change)
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    performanceMetrics.cacheHits++;
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    performanceMetrics.cacheMisses++;
    performanceMetrics.networkRequests++;
    return networkResponse;
  } catch (error) {
    performanceMetrics.cacheMisses++;
    throw error;
  }
}

async function handleNavigationRequest(request) {
  const cache = await caches.open(CACHE_NAMES.dynamic);
  
  // Stale While Revalidate for navigation requests
  const cachedResponse = await cache.match(request);
  
  // Return cached version immediately if available
  if (cachedResponse) {
    performanceMetrics.cacheHits++;
    
    // Update cache in background
    fetch(request).then(response => {
      if (response.ok) {
        cache.put(request, response);
      }
    }).catch(() => {
      // Ignore background update errors
    });
    
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetchWithTimeout(request, 3000);
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    performanceMetrics.cacheMisses++;
    performanceMetrics.networkRequests++;
    return networkResponse;
  } catch (error) {
    // Fallback to offline page for supported routes
    if (isOfflineCapableRoute(request.url)) {
      performanceMetrics.offlinePageViews++;
      return await caches.match('/offline.html') || 
             new Response('Offline - Please check your connection', { status: 503 });
    }
    throw error;
  }
}

// ===== UTILITY FUNCTIONS =====

function isStaticAsset(url) {
  const staticExtensions = ['.js', '.css', '.html'];
  return staticExtensions.some(ext => url.pathname.endsWith(ext));
}

function isAPIRequest(url) {
  return url.pathname.startsWith('/api/');
}

function isImageRequest(url) {
  const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif'];
  return imageExtensions.some(ext => url.pathname.endsWith(ext));
}

function isFontRequest(url) {
  const fontExtensions = ['.woff', '.woff2', '.ttf', '.eot'];
  return fontExtensions.some(ext => url.pathname.endsWith(ext));
}

function isImportantAPIData(url) {
  const importantEndpoints = [
    '/api/congress-members',
    '/api/analytics/summary',
    '/api/user/profile'
  ];
  return importantEndpoints.some(endpoint => url.includes(endpoint));
}

function isOfflineCapableRoute(url) {
  const urlObj = new URL(url);
  return OFFLINE_ROUTES.some(route => urlObj.pathname.startsWith(route));
}

async function fetchWithTimeout(request, timeout = 5000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(request, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

function getOptimizedImageRequest(request) {
  // Check if browser supports WebP
  const supportsWebP = self.clients && 
    self.clients.matchAll && 
    request.headers.get('Accept')?.includes('image/webp');
  
  if (supportsWebP && !request.url.includes('.webp')) {
    const url = new URL(request.url);
    url.searchParams.set('format', 'webp');
    url.searchParams.set('quality', '85');
    return new Request(url.toString(), request);
  }
  
  return null;
}

async function shouldCacheImage(response) {
  // Don't cache images larger than 1MB
  const contentLength = response.headers.get('content-length');
  if (contentLength && parseInt(contentLength) > 1024 * 1024) {
    return false;
  }
  return true;
}

// ===== CACHE MANAGEMENT =====

async function cleanupOldCaches() {
  const cacheNames = await caches.keys();
  const validCacheNames = Object.values(CACHE_NAMES);
  
  const deletionPromises = cacheNames.map(cacheName => {
    if (!validCacheNames.includes(cacheName)) {
      console.log('🗑️ Deleting old cache:', cacheName);
      return caches.delete(cacheName);
    }
  });
  
  await Promise.all(deletionPromises);
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const requests = await cache.keys();
  
  if (requests.length > maxEntries) {
    const deletePromises = requests
      .slice(0, requests.length - maxEntries)
      .map(request => cache.delete(request));
    
    await Promise.all(deletePromises);
  }
}

// Regular cache cleanup
setInterval(async () => {
  for (const [name, config] of Object.entries(CACHE_CONFIG)) {
    await trimCache(CACHE_NAMES[name.toLowerCase()], config.maxEntries);
  }
}, 60 * 60 * 1000); // Every hour

// ===== OFFLINE DATA MANAGEMENT =====

let offlineDB;

async function initializeOfflineDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('UCPOfflineDB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      offlineDB = request.result;
      resolve(offlineDB);
    };
    
    request.onupgradeneeded = event => {
      const db = event.target.result;
      
      // Create stores for offline data
      if (!db.objectStoreNames.contains('apiData')) {
        const apiStore = db.createObjectStore('apiData', { keyPath: 'url' });
        apiStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('userActions')) {
        db.createObjectStore('userActions', { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

async function storeOfflineData(url, data) {
  if (!offlineDB) return;
  
  const transaction = offlineDB.transaction(['apiData'], 'readwrite');
  const store = transaction.objectStore('apiData');
  
  await store.put({
    url: url,
    data: data,
    timestamp: Date.now()
  });
}

async function getOfflineData(url) {
  if (!offlineDB) return null;
  
  const transaction = offlineDB.transaction(['apiData'], 'readonly');
  const store = transaction.objectStore('apiData');
  const result = await store.get(url);
  
  if (result && (Date.now() - result.timestamp) < 24 * 60 * 60 * 1000) {
    return result.data;
  }
  
  return null;
}

// ===== BACKGROUND SYNC =====

async function initializeBackgroundSync() {
  // Register for background sync events
  if ('serviceWorker' in self && 'sync' in self.registration) {
    self.addEventListener('sync', handleBackgroundSync);
  }
}

async function handleBackgroundSync(event) {
  if (event.tag === 'background-sync-ucp') {
    event.waitUntil(performBackgroundSync());
  }
}

async function performBackgroundSync() {
  performanceMetrics.backgroundSyncs++;
  
  try {
    // Sync pending user actions
    await syncPendingActions();
    
    // Update critical data
    await updateCriticalCache();
    
    // Clean up old offline data
    await cleanupOfflineData();
    
    console.log('✅ Background sync completed');
  } catch (error) {
    console.error('Background sync failed:', error);
  }
}

async function syncPendingActions() {
  if (!offlineDB) return;
  
  const transaction = offlineDB.transaction(['userActions'], 'readonly');
  const store = transaction.objectStore('userActions');
  const actions = await store.getAll();
  
  for (const action of actions) {
    try {
      // Attempt to sync the action
      await fetch(action.url, {
        method: action.method,
        headers: action.headers,
        body: action.body
      });
      
      // Remove from pending actions on success
      const deleteTransaction = offlineDB.transaction(['userActions'], 'readwrite');
      await deleteTransaction.objectStore('userActions').delete(action.id);
    } catch (error) {
      console.log('Action sync failed, will retry:', action.id);
    }
  }
}

async function updateCriticalCache() {
  const criticalEndpoints = [
    '/api/congress-members?limit=100',
    '/api/analytics/summary',
    '/api/social-sentiment/trending'
  ];
  
  for (const endpoint of criticalEndpoints) {
    try {
      const response = await fetch(endpoint);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAMES.api);
        cache.put(endpoint, response);
      }
    } catch (error) {
      console.log('Failed to update cache for:', endpoint);
    }
  }
}

async function cleanupOfflineData() {
  if (!offlineDB) return;
  
  const transaction = offlineDB.transaction(['apiData'], 'readwrite');
  const store = transaction.objectStore('apiData');
  const index = store.index('timestamp');
  
  // Delete data older than 7 days
  const cutoff = Date.now() - (7 * 24 * 60 * 60 * 1000);
  const range = IDBKeyRange.upperBound(cutoff);
  
  const request = index.openCursor(range);
  request.onsuccess = event => {
    const cursor = event.target.result;
    if (cursor) {
      cursor.delete();
      cursor.continue();
    }
  };
}

// ===== PERFORMANCE MONITORING =====

// Send performance metrics to analytics
setInterval(() => {
  if (performanceMetrics.networkRequests > 0) {
    // Calculate cache hit rate
    const totalRequests = performanceMetrics.cacheHits + performanceMetrics.cacheMisses;
    const hitRate = totalRequests > 0 ? (performanceMetrics.cacheHits / totalRequests) * 100 : 0;
    
    // Send to analytics (when online)
    fetch('/api/analytics/service-worker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...performanceMetrics,
        hitRate: hitRate.toFixed(2),
        timestamp: Date.now()
      })
    }).catch(() => {
      // Ignore analytics errors
    });
    
    // Reset metrics
    performanceMetrics = {
      cacheHits: 0,
      cacheMisses: 0,
      networkRequests: 0,
      offlinePageViews: 0,
      backgroundSyncs: 0
    };
  }
}, 60 * 1000); // Every minute

// ===== MESSAGE HANDLING =====

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_METRICS') {
    event.ports[0].postMessage(performanceMetrics);
  }
  
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    Promise.all(Object.values(CACHE_NAMES).map(name => caches.delete(name)))
      .then(() => {
        event.ports[0].postMessage({ success: true });
      })
      .catch(error => {
        event.ports[0].postMessage({ success: false, error: error.message });
      });
  }
});

console.log('🔧 Service Worker: Loaded and ready for high-performance caching');