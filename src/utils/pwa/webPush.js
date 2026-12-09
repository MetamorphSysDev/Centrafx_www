import { API_ROUTES } from '@/app/constants/app-constants';
import { parseApiData } from '@/utils/helpers/api';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

export function getPushSupport() {
  if (typeof window === 'undefined') {
    return { supported: false, secureContext: false, serviceWorker: false, pushManager: false };
  }
  return {
    supported: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    secureContext: Boolean(window.isSecureContext),
    serviceWorker: 'serviceWorker' in navigator,
    pushManager: 'PushManager' in window,
  };
}

export function getNotificationPermission() {
  if (typeof Notification === 'undefined') return 'denied';
  return Notification.permission;
}

export async function fetchVapidPublicKey(api) {
  const response = await api.get(API_ROUTES.PUSH_VAPID_PUBLIC_KEY);
  const data = parseApiData(response);
  const key = data?.publicKey || data?.public_key || '';
  return typeof key === 'string' && key.trim() && key !== 'CHANGE_ME' ? key.trim() : '';
}

export async function getExistingSubscription() {
  if (!('serviceWorker' in navigator)) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

export async function subscribeToPush(api) {
  const vapidKey = await fetchVapidPublicKey(api);
  if (!vapidKey) {
    const error = new Error('vapid_not_configured');
    error.code = 'vapid_not_configured';
    throw error;
  }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    const error = new Error('permission_denied');
    error.code = 'permission_denied';
    throw error;
  }
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidKey),
    });
  }
  await api.post(API_ROUTES.PUSH_SUBSCRIBE, { subscription: subscription.toJSON() });
  return subscription;
}

export async function unsubscribeFromPush(api) {
  const subscription = await getExistingSubscription();
  if (!subscription) return false;
  const endpoint = subscription.endpoint;
  try {
    await api.delete(API_ROUTES.PUSH_SUBSCRIBE, { data: { endpoint }, params: { endpoint } });
  } catch {
    // Local unsubscribe still clears the browser subscription.
  }
  await subscription.unsubscribe();
  return true;
}

/**
 * Resolve a copy key for the push status line under Settings.
 * Fully active → null (hide status or show active).
 */
export function resolvePushStatusKey({ permission, vapidKey, prefPush, subscription }) {
  const support = getPushSupport();
  if (!support.supported) return 'settings.pushStatus.unsupported';
  if (!support.secureContext) return 'settings.pushStatus.insecure';
  if (!prefPush) return 'settings.pushStatus.prefOff';
  if (permission === 'denied') return 'settings.pushStatus.denied';
  if (!vapidKey) return 'settings.pushStatus.noVapid';
  if (permission === 'default') return 'settings.pushStatus.default';
  if (!subscription) return 'settings.pushStatus.needSubscribe';
  return 'settings.pushStatus.active';
}
