import axios from 'axios';
import { API_BASE_URL, API_ROUTES } from '@/app/constants/app-constants';

let refreshInFlight = null;
let onTokenRefreshed = null;

export function registerTokenRefreshHandler(handler) {
  onTokenRefreshed = handler;
}

async function requestNewAccessToken() {
  const response = await axios.post(
    `${API_BASE_URL}${API_ROUTES.AUTH_REFRESH}`,
    {},
    {
      headers: { 'Content-Type': 'application/json' },
      withCredentials: true,
    }
  );
  const accessToken = response.data?.data?.accessToken;
  if (!accessToken) {
    throw new Error('Refresh response did not include an access token');
  }
  onTokenRefreshed?.(accessToken);
  return accessToken;
}

export function refreshAccessToken() {
  if (refreshInFlight) {
    return refreshInFlight;
  }
  refreshInFlight = requestNewAccessToken()
    .catch(() => null)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}