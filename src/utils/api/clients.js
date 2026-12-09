import axios from 'axios';
import {
  API_BASE_URL,
  AUTH_STORAGE_KEYS,
  PUBLIC_AUTH_PATHS
} from '@/app/constants/app-constants';
import { refreshAccessToken } from '@/utils/api/tokenRefresh';
import { clearAllDeskPublished } from '@/utils/helpers/deskSession';

let apiInstance = null;
let publicInstance = null;
let latestAccessToken = null;

function isPublicAuthRequest(config) {
  const url = String(config?.url || '');
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

function endSession() {
  latestAccessToken = null;
  localStorage.removeItem(AUTH_STORAGE_KEYS.PERSISTENT);
  sessionStorage.removeItem(AUTH_STORAGE_KEYS.SESSION);
  clearAllDeskPublished();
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

function setAuthorizationHeader(headers, token) {
  if (!headers || !token) return;
  if (typeof headers.set === 'function') {
    headers.set('Authorization', `Bearer ${token}`);
    return;
  }
  headers.Authorization = `Bearer ${token}`;
}

function createApiInstance() {
  const instance = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
    withCredentials: true,
    // Never follow absolute cross-origin redirects (cached 301s to :8080 strip auth).
    maxRedirects: 0,
  });

  instance.interceptors.request.use(
    (config) => {
      if (latestAccessToken) {
        setAuthorizationHeader(config.headers, latestAccessToken);
      }
      if (config.data instanceof FormData) {
        if (typeof config.headers?.delete === 'function') {
          config.headers.delete('Content-Type');
        } else if (config.headers) {
          delete config.headers['Content-Type'];
        }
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

      // Only clear the session when refresh itself fails. A resource 401 after a
      // successful refresh (e.g. notify misroute / cached redirect) must not force logout.
      if (status === 401 && original && !isPublicAuthRequest(original) && !original.cfxRetried) {
        original.cfxRetried = true;
        const accessToken = await refreshAccessToken();
        if (accessToken) {
          latestAccessToken = accessToken;
          original.headers = original.headers || {};
          setAuthorizationHeader(original.headers, accessToken);
          return instance.request(original);
        }
        endSession();
      }

      return Promise.reject(toApiError(error));
    }
  );

  return instance;
}

export function cfxApi(token) {
  if (token) {
    latestAccessToken = token;
  }

  if (!token) {
    if (!publicInstance) publicInstance = createApiInstance();
    return publicInstance;
  }

  if (!apiInstance) {
    apiInstance = createApiInstance();
  }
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
