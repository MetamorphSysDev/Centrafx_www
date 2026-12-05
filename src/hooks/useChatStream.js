import { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { API_BASE_URL, API_ROUTES, CHAT_HEARTBEAT_EVENT } from '@/app/constants/app-constants';
import { appendChatMessage, setStreamConnected } from '@/store/features/community/communitySlice';

export function useChatStream(roomId, token) {
  const dispatch = useDispatch();
  const sourceRef = useRef(null);

  useEffect(() => {
    if (!roomId || !token) return undefined;

    const url = `${API_BASE_URL}${API_ROUTES.CHAT_STREAM}/${roomId}/stream?token=${encodeURIComponent(token)}`;
    const source = new EventSource(url);
    sourceRef.current = source;

    source.onopen = () => dispatch(setStreamConnected(true));
    source.onerror = () => dispatch(setStreamConnected(false));

    source.onmessage = (event) => {
      if (event.data === CHAT_HEARTBEAT_EVENT) return;
      try {
        const payload = JSON.parse(event.data);
        if (payload?.type === CHAT_HEARTBEAT_EVENT) return;
        dispatch(appendChatMessage(payload));
      } catch {
        // Non-JSON payloads are ignored
      }
    };

    return () => {
      source.close();
      dispatch(setStreamConnected(false));
    };
  }, [roomId, token, dispatch]);
}