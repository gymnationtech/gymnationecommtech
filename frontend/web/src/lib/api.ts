import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ================= SOLUTION #1: IN-FLIGHT DEDUP + INSTANT SWR CACHE =================
const PUBLIC_GET_PREFIXES = [
  '/home',
  '/products',
  '/categories',
  '/membership-plans',
  '/personal-training',
  '/trainers',
  '/why-us',
  '/stats',
  '/gallery',
  '/testimonials',
  '/faq',
  '/hero-slides',
  '/marquee',
  '/pages/',
  '/settings',
];

const PRIVATE_SKIP_PREFIXES = [
  '/auth',
  '/orders',
  '/cart',
  '/checkout',
  '/membership/my-card',
  '/shipping',
  '/admin',
];

const CACHE_STORAGE_PREFIX = 'gn_web_swr_v1:';
const SOFT_STALE_MS = 30_000; // Revalidate silently after 30s
const MAX_CACHE_TTL_MS = 5 * 60_000; // Instant cache valid up to 5 minutes

interface SwrCacheEntry {
  data: any;
  savedAt: number;
}

const memorySwrCache = new Map<string, SwrCacheEntry>();
const inFlightGets = new Map<string, Promise<AxiosResponse<any>>>();

const isCacheablePublicGet = (url: string, config?: AxiosRequestConfig): boolean => {
  if (typeof window === 'undefined') return false;
  const headers = config?.headers as Record<string, any> | undefined;
  if (headers?.['x-no-cache']) return false;
  const cleanPath = url.split('?')[0] || '';
  if (cleanPath.startsWith('/personal-training/enquiries')) return false;
  if (PRIVATE_SKIP_PREFIXES.some((p) => cleanPath.startsWith(p))) return false;
  return PUBLIC_GET_PREFIXES.some((p) => cleanPath.startsWith(p));
};

const getCacheKey = (url: string, config?: AxiosRequestConfig): string => {
  if (!config?.params) return url;
  return `${url}?${JSON.stringify(config.params)}`;
};

const readSwrCache = (key: string): SwrCacheEntry | null => {
  const mem = memorySwrCache.get(key);
  if (mem && Date.now() - mem.savedAt < MAX_CACHE_TTL_MS) {
    return mem;
  }
  try {
    const raw = localStorage.getItem(`${CACHE_STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SwrCacheEntry;
    if (parsed && typeof parsed.savedAt === 'number' && Date.now() - parsed.savedAt < MAX_CACHE_TTL_MS) {
      memorySwrCache.set(key, parsed);
      return parsed;
    }
    localStorage.removeItem(`${CACHE_STORAGE_PREFIX}${key}`);
  } catch {
    // ignore storage errors
  }
  return null;
};

const writeSwrCache = (key: string, data: any) => {
  const entry: SwrCacheEntry = { data, savedAt: Date.now() };
  memorySwrCache.set(key, entry);
  try {
    localStorage.setItem(`${CACHE_STORAGE_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // ignore quota errors
  }
};

export const clearPublicApiCache = () => {
  memorySwrCache.clear();
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_STORAGE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
};

const originalGet = apiClient.get.bind(apiClient);

const fetchAndCacheDeduped = (
  cacheKey: string,
  url: string,
  config?: AxiosRequestConfig
): Promise<AxiosResponse<any>> => {
  const existing = inFlightGets.get(cacheKey);
  if (existing) return existing;

  const promise = originalGet(url, config)
    .then((res) => {
      if (res?.status >= 200 && res?.status < 300 && res.data !== undefined) {
        writeSwrCache(cacheKey, res.data);
      }
      return res;
    })
    .finally(() => {
      inFlightGets.delete(cacheKey);
    });

  inFlightGets.set(cacheKey, promise);
  return promise;
};

if (typeof window !== 'undefined') {
  apiClient.get = (async (url: string, config?: AxiosRequestConfig) => {
    if (!isCacheablePublicGet(url, config)) {
      return originalGet(url, config);
    }

    const cacheKey = getCacheKey(url, config);
    const cached = readSwrCache(cacheKey);

    if (cached) {
      // Silently refresh stale cache in the background without blocking UI
      if (Date.now() - cached.savedAt > SOFT_STALE_MS) {
        fetchAndCacheDeduped(cacheKey, url, config).catch(() => {});
      }
      return {
        data: cached.data,
        status: 200,
        statusText: 'OK (SWR Cache)',
        headers: {},
        config: (config || {}) as any,
      } as AxiosResponse<any>;
    }

    return fetchAndCacheDeduped(cacheKey, url, config);
  }) as typeof apiClient.get;

  apiClient.interceptors.request.use((config) => {
    if (config.method && config.method.toLowerCase() !== 'get') {
      clearPublicApiCache();
    }
    try {
      const token = localStorage.getItem('gn_customer_token');
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // ignore
    }
    return config;
  });

  let refreshPromise: Promise<string | null> | null = null;

  apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;
      if (
        error.response?.status === 401 &&
        originalRequest &&
        !originalRequest._retry &&
        !originalRequest.url?.includes('/auth/refresh') &&
        !originalRequest.url?.includes('/auth/login')
      ) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true })
              .then((res) => {
                const newToken = res.data?.data?.accessToken;
                if (newToken) {
                  localStorage.setItem('gn_customer_token', newToken);
                  if (res.data?.data?.customer) {
                    localStorage.setItem('gn_customer_user', JSON.stringify(res.data.data.customer));
                  }
                  return newToken as string;
                }
                return null;
              })
              .catch(() => null)
              .finally(() => {
                refreshPromise = null;
              });
          }

          const newToken = await refreshPromise;
          if (newToken) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return apiClient(originalRequest);
          }
        } catch {
          // ignore
        }
      }
      return Promise.reject(error);
    }
  );
}
