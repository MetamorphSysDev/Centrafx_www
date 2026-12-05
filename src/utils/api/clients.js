import axios from 'axios';
import { API_BASE_URL, AUTH_STORAGE_KEYS } from '@/app/constants/app-constants';
import { refreshAccessToken } from '@/utils/api/tokenRefresh';

let apiInstance = null;
let publicInstance = null;

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/invite-signup',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
];

function isPublicAuthRequest(config) {
  const url = String(config?.url || '');
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

function endSession() {
  localStorage.removeItem(AUTH_STORAGE_KEYS.PERSISTENT);
  sessionStorage.removeItem(AUTH_STORAGE_KEYS.SESSION);
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

function toApiError(error) {
  const status = error.response?.status;
  const data = error.response?.data;
  const message =
    data?.message ||
    data?.error ||
    error.message ||
    'An unexpected error occurred';

  const err = new Error(message);
  err.status = status;
  err.errors = Array.isArray(data?.errors) ? data.errors : [];
  err.data = data;
  return err;
}

function createApiInstance(token) {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
    withCredentials: true,
  });

  instance.interceptors.request.use(
    (config) => {
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const status = error.response?.status;
      const original = error.config;

      if (status === 401 && original && !isPublicAuthRequest(original)) {
        if (!original.cfxRetried) {
          const accessToken = await refreshAccessToken();
          if (accessToken) {
            original.cfxRetried = true;
            original.headers.Authorization = `Bearer ${accessToken}`;
            return instance.request(original);
          }
        }
        endSession();
      }

      return Promise.reject(toApiError(error));
    }
  );

  return instance;
}

export function cfxApi(token) {
  if (!token) {
    if (!publicInstance) publicInstance = createApiInstance(null);
    return publicInstance;
  }
  apiInstance = createApiInstance(token);
  return apiInstance;
}

export function getApiWithAuth() {
  try {
    const stored =
      localStorage.getItem(AUTH_STORAGE_KEYS.PERSISTENT) ||
      sessionStorage.getItem(AUTH_STORAGE_KEYS.SESSION);
    if (stored) {
      const parsed = JSON.parse(stored);
      return cfxApi(parsed.accessToken);
    }
  } catch {
    // Invalid stored data
  }
  return cfxApi();
}

export default cfxApi;