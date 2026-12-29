import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'eventflow_token';
export const USER_STORAGE_KEY = 'eventflow_user';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthCredentialRoute =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthCredentialRoute && localStorage.getItem(TOKEN_STORAGE_KEY)) {
      window.dispatchEvent(
        new CustomEvent('auth:expired', {
          detail: {
            message: error.response?.data?.message || 'Your session has expired. Please log in again.',
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback;

export default api;
