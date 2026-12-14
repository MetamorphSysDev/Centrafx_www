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
const RECONNECT_MS = 3000;
let snapshot = { source: null, asOf: null, quotes: [], previous: {}, error: null, connected: false };
const listeners = new Set();
let currentToken = null;
let source = null;
let reconnectTimer = null;
let started = false;
let connecting = false;

function emit(next) {
  snapshot = next;
  listeners.forEach((fn) => fn(snapshot));
}

function applyQuotesPayload(body) {
  const previous = Object.fromEntries(snapshot.quotes.map((q) => [q.symbol, q.last]));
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
  if (!started || document.hidden || !currentToken || reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect().catch(() => {});
  }, RECONNECT_MS);
}

async function connect() {
  if (!started || document.hidden || !currentToken || source || connecting) return;
  connecting = true;

  try {
    const api = cfxApi(currentToken);
    const ticketResponse = await api.post(API_ROUTES.MARKET_QUOTES_STREAM_TICKET);
    if (!started || document.hidden || !currentToken) {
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
    source = es;
    connecting = false;

    es.addEventListener('connected', () => {
      emit({ ...snapshot, connected: true, error: null });
    });

    es.addEventListener('quotes', (event) => {
      try {
        applyQuotesPayload(JSON.parse(event.data));
      } catch {
        // ignore malformed frames
      }
    });

    es.addEventListener('stream_error', (event) => {
      try {
        const body = JSON.parse(event.data);
        emit({ ...snapshot, connected: false, error: new Error(body.message || 'Stream error') });
      } catch {
        // ignore
      }
    });

    es.onerror = () => {
      emit({ ...snapshot, connected: false });
      closeStream();
      scheduleReconnect();
    };
  } catch (error) {
    connecting = false;
    emit({ ...snapshot, connected: false, error });
    scheduleReconnect();
  }
}

function onVisibility() {
  if (document.hidden) {
    closeStream();
    emit({ ...snapshot, connected: false });
    return;
  }
  connect().catch(() => {});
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
