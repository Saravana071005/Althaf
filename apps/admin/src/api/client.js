import { io } from 'socket.io-client';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).replace(/\/+$/, '');

export const ORDERING_APP_URL = (
  import.meta.env.VITE_ORDERING_APP_URL || 'http://localhost:5173'
).replace(/\/+$/, '');

export const AVAILABILITY_APP_URL = (
  import.meta.env.VITE_AVAILABILITY_APP_URL || 'http://localhost:5175'
).replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'altaf_admin_jwt_token';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(path, options = {}) {
  const token = getAuthToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({
    ok: false,
    message: `Unexpected server response (${response.status}).`,
  }));

  if (!response.ok || payload.ok === false) {
    const err = new Error(payload.message || `Request failed with status ${response.status}`);
    err.status = response.status;
    err.details = payload.details;
    throw err;
  }

  return payload.data;
}

export function createRealtimeSocket() {
  return io(API_BASE_URL, {
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnectionAttempts: 2,
    reconnectionDelay: 2000,
    timeout: 5000,
  });
}
