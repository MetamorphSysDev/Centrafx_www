import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { API_BASE_URL, API_ROUTES } from '@/app/constants/app-constants';
import { parseApiData } from '@/utils/helpers/api';

/**
 * Live quotes over SSE (GET /market/quotes/stream), shared by every component on the page
 * (one stream, many readers). The API decides the provider; `source` is "seed" while prices
 * are sample data. Comment heartbeats keep the connection alive. The stream pauses while
 * the tab is hidden and reconnects when it becomes visible again.
 */
const RECONNECT_MS_MIN = 3000;
const RECONNECT_MS_MAX = 60000;
let snapshot = { source: null, asOf: null, quotes: [], previous: {}, error: null, connected: false };
const listeners = new Set();
let currentToken = null;
let source = null;
let reconnectTimer = null;
let started = false;
let connecting = false;
let connectGeneration = 0;
let reconnectAttempt = 0;
let authBlocked = false;

function emit(next) {
  snapshot = next;
  listeners.forEach((fn) => fn(snapshot));
}

function applyQuotesPayload(body) {
  const previous = Object.fromEntries(snapshot.quotes.map((q) => [q.symbol, q.last]));
  reconnectAttempt = 0;
  emit({
    source: body.source || null,
    asOf: body.asOf || null,
    quotes: body.quotes || [],
    previous,
    error: null,
    connected: true
  });
}

function closeStream() {
  connectGeneration += 1;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (source) {
    source.close();
    source = null;
  }
  connecting = false;
}

function scheduleReconnect() {
  if (!started || document.hidden || !currentToken || reconnectTimer || authBlocked) return;
  const delay = Math.min(RECONNECT_MS_MAX, RECONNECT_MS_MIN * (2 ** reconnectAttempt));
  reconnectAttempt += 1;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect().catch(() => {});
  }, delay);
}

function isAuthFailure(error) {
  const status = Number(error?.status);
  return status === 401 || status === 403;
}

async function connect() {
  if (!started || document.hidden || !currentToken || source || connecting || authBlocked) return;
  connecting = true;
  const generation = ++connectGeneration;

  try {
    const api = cfxApi(currentToken);
    const ticketResponse = await api.post(API_ROUTES.MARKET_QUOTES_STREAM_TICKET);
    if (generation !== connectGeneration || !started || document.hidden || !currentToken) {
      connecting = false;
      return;
    }

    const ticketData = parseApiData(ticketResponse);
    const ticket = ticketData?.ticket;
    if (!ticket) {
      connecting = false;
      emit({ ...snapshot, connected: false, error: new Error('Missing stream ticket') });
      scheduleReconnect();
      return;
    }

    const url = `${API_BASE_URL}${API_ROUTES.MARKET_QUOTES_STREAM}?streamTicket=${encodeURIComponent(ticket)}`;
    const es = new EventSource(url);
    if (generation !== connectGeneration || !started || document.hidden || !currentToken) {
      es.close();
      connecting = false;
      return;
    }

    source = es;
    connecting = false;

    es.addEventListener('connected', () => {
      if (generation !== connectGeneration) return;
      reconnectAttempt = 0;
      emit({ ...snapshot, connected: true, error: null });
    });

    es.addEventListener('quotes', (event) => {
      if (generation !== connectGeneration) return;
      try {
        applyQuotesPayload(JSON.parse(event.data));
      } catch {
        // ignore malformed frames
      }
    });

    es.addEventListener('stream_error', (event) => {
      if (generation !== connectGeneration) return;
      try {
        const body = JSON.parse(event.data);
        emit({ ...snapshot, connected: false, error: new Error(body.message || 'Stream error') });
      } catch {
        // ignore
      }
    });

    es.onerror = () => {
      if (generation !== connectGeneration) return;
      emit({ ...snapshot, connected: false });
      closeStream();
      scheduleReconnect();
    };
  } catch (error) {
    if (generation !== connectGeneration) {
      connecting = false;
      return;
    }
    connecting = false;
    emit({ ...snapshot, connected: false, error });
    if (isAuthFailure(error)) {
      authBlocked = true;
      return;
    }
    scheduleReconnect();
  }
}

function onVisibility() {
  if (document.hidden) {
    closeStream();
    emit({ ...snapshot, connected: false });
    return;
  }
  if (!authBlocked) connect().catch(() => {});
}

function start() {
  if (started) return;
  started = true;
  document.addEventListener('visibilitychange', onVisibility);
  connect().catch(() => {});
}

function stop() {
  if (!started && !currentToken) return;
  started = false;
  currentToken = null;
  authBlocked = false;
  reconnectAttempt = 0;
  document.removeEventListener('visibilitychange', onVisibility);
  closeStream();
  emit({ ...snapshot, connected: false });
}

function syncToken(token) {
  if (!token) {
    stop();
    return;
  }
  if (token === currentToken && started) return;
  currentToken = token;
  authBlocked = false;
  reconnectAttempt = 0;
  closeStream();
  if (!started) start();
  else connect().catch(() => {});
}

export function useQuotes() {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [state, setState] = useState(snapshot);

  useEffect(() => {
    listeners.add(setState);
    syncToken(token);
    return () => {
      listeners.delete(setState);
      if (!listeners.size) stop();
    };
  }, [token]);

  return state;
}

export function useQuote(symbol) {
  const state = useQuotes();
  return {
    quote: state.quotes.find((q) => q.symbol === symbol) || null,
    previous: state.previous[symbol],
    source: state.source,
    connected: state.connected
  };
}
