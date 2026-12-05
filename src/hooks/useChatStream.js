import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { API_BASE_URL, API_ROUTES, CHAT_HEARTBEAT_EVENT } from '@/app/constants/app-constants';
import { cfxApi } from '@/utils/api/clients';
import { parseApiData } from '@/utils/helpers/api';
import {
  appendChatMessage,
  mapMessage,
  setStreamConnected,
} from '@/store/features/community/communitySlice';

export function useChatStream(roomId, token) {
  const dispatch = useDispatch();
  const sourceRef = useRef(null);
  const currentUserId = useSelector(
    (state) => state.auth.data?.actor?.uuid || state.auth.data?.actor?.id
  );

  useEffect(() => {
    if (!roomId || !token) return undefined;

    let cancelled = false;
    let source = null;

    async function connect() {
      try {
        const api = cfxApi(token);
        const ticketResponse = await api.post(API_ROUTES.CHAT_STREAM_TICKET(roomId));
        if (cancelled) return;

        const ticketData = parseApiData(ticketResponse);
        const ticket = ticketData?.ticket;
        if (!ticket) {
          dispatch(setStreamConnected(false));
          return;
        }

        const url = `${API_BASE_URL}${API_ROUTES.CHAT_STREAM}/${roomId}/stream?streamTicket=${encodeURIComponent(ticket)}`;
        source = new EventSource(url);
        sourceRef.current = source;

        source.onopen = () => dispatch(setStreamConnected(true));
        source.onerror = () => dispatch(setStreamConnected(false));

        source.onmessage = (event) => {
          if (event.data === CHAT_HEARTBEAT_EVENT) return;
          try {
            const payload = JSON.parse(event.data);
            if (payload?.type === CHAT_HEARTBEAT_EVENT) return;
            const mapped = mapMessage(payload, currentUserId);
            if (mapped) dispatch(appendChatMessage(mapped));
          } catch {
            // Non-JSON payloads are ignored
          }
        };
      } catch {
        if (!cancelled) dispatch(setStreamConnected(false));
      }
    }

    connect();

    return () => {
      cancelled = true;
      if (source) source.close();
      if (sourceRef.current) {
        sourceRef.current.close();
        sourceRef.current = null;
      }
      dispatch(setStreamConnected(false));
    };
  }, [roomId, token, dispatch, currentUserId]);
}
