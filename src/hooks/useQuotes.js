import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';

/**
 * Live quotes from GET /market/quotes, shared by every component on the page (one poll, many readers).
 * The API decides the provider; `source` is "seed" while prices are sample data.
 * Polling pauses while the tab is hidden.
 */
const POLL_MS = 5000;
let snapshot = { source: null, asOf: null, quotes: [], previous: {}, error: null };
const listeners = new Set();
let timer = null;
let currentToken = null;

function emit(next) {
  snapshot = next;
  listeners.forEach((fn) => fn(snapshot));
}

async function poll() {
  if (document.hidden || !currentToken) return;
  try {
    const { data } = await cfxApi(currentToken).get(API_ROUTES.MARKET_QUOTES);
    const body = data?.data || {};
    const previous = Object.fromEntries(snapshot.quotes.map((q) => [q.symbol, q.last]));
    emit({ source: body.source || null, asOf: body.asOf || null, quotes: body.quotes || [], previous, error: null });
  } catch (error) {
    emit({ ...snapshot, error });
  }
}

function start() {
  if (timer) return;
  poll();
  timer = setInterval(poll, POLL_MS);
  document.addEventListener('visibilitychange', poll);
}

function stop() {
  clearInterval(timer);
  timer = null;
  document.removeEventListener('visibilitychange', poll);
}

export function useQuotes() {
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [state, setState] = useState(snapshot);

  useEffect(() => {
    currentToken = token;
    listeners.add(setState);
    start();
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
  };
}
