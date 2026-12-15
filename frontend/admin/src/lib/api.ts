import axios from 'axios';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('gn_admin_token', token);
    } else {
      localStorage.removeItem('gn_admin_token');
    }
  }
};

export const getAccessToken = (): string | null => {
  if (accessToken) return accessToken;
  if (typeof window !== 'undefined') {
    accessToken = localStorage.getItem('gn_admin_token');
  }
  return accessToken;
};

const ADMIN_GET_CACHE_TTL_MS = 25_000;
const adminGetCache = new Map<string, { response: any; expiresAt: number }>();

export const clearAdminApiCache = () => {
  adminGetCache.clear();
};

// Request interceptor to attach access token & invalidate cache on mutations
apiClient.interceptors.request.use(
  (config) => {
    if (config.method && config.method.toLowerCase() !== 'get') {
      adminGetCache.clear();
    }
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Instant GET cache for smooth sub-second Admin tab switching
const originalGet = apiClient.get.bind(apiClient);
apiClient.get = (async (url: string, config?: any) => {
  const skipCache = Boolean(config?.headers?.['x-no-cache']) || /\/admin\/orders\/[^/?]+/.test(url);
  const cacheKey = config?.params ? `${url}?${JSON.stringify(config.params)}` : url;

  if (!skipCache) {
    const hit = adminGetCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.response;
    }
  }

  const res = await originalGet(url, config);
  if (!skipCache && res?.status >= 200 && res?.status < 300) {
    adminGetCache.set(cacheKey, {
      response: res,
      expiresAt: Date.now() + ADMIN_GET_CACHE_TTL_MS,
    });
  }
  return res;
}) as typeof apiClient.get;

// Response interceptor to handle token refresh on 401
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/admin/auth/login')) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${API_BASE_URL}/admin/auth/refresh`,
          {},
          { withCredentials: true }
        );

        const newToken = data.data.accessToken;
        setAccessToken(newToken);
        processQueue(null, newToken);

        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        setAccessToken(null);
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
          window.location.href = '/admin/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
