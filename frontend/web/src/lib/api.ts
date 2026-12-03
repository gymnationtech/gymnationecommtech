import axios from 'axios';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

if (typeof window !== 'undefined') {
  apiClient.interceptors.request.use((config) => {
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
