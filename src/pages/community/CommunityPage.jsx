import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchCommunity,
  fetchChatMessages,
  sendChatMessage,
  setActiveRoom,
} from '@/store/features/community/communitySlice';
import { useAuth } from '@/hooks/useAuth';
import { useChatStream } from '@/hooks/useChatStream';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function highlightPairs(text) {
  const parts = String(text || '').split(/(\b(?:EURUSD|GBPUSD|XAUUSD|XAU|US500|DXY)\b(?:\s[\d.]+)?)/gi);
  return parts.map((part, index) => {
    if (/^(EURUSD|GBPUSD|XAUUSD|XAU|US500|DXY)/i.test(part)) {
      return (
        <span className="pair-inline" key={`${part}-${index}`}>
          {part}
        </span>
      );
    }
    return <span key={`${part}-${index}`}>{part}</span>;
  });
}

function CommunityPage() {
  const dispatch = useDispatch();
  const { accessToken, actor } = useAuth();
  const { items: rooms, messages, activeRoomId, streamConnected, loading } = useSelector(
    (state) => state.community
  );
  const [draft, setDraft] = useState('');

  useEffect(() => {
    dispatch(fetchCommunity({}));
  }, [dispatch]);

  const roomList = useMemo(
    () =>
      (rooms || []).map((room) => ({
        id: room.id,
        name: room.name,
        meta: room.onlineCount != null ? `${room.onlineCount} online` : null,
        tick: room.tick,
        up: room.up,
      })),
    [rooms]
  );

  const roomId = activeRoomId || roomList[0]?.id;

  useEffect(() => {
    if (roomList.length && !activeRoomId) {
      dispatch(setActiveRoom(roomList[0].id));
    }
  }, [roomList, activeRoomId, dispatch]);

  useEffect(() => {
    if (roomId) dispatch(fetchChatMessages({ roomId }));
  }, [dispatch, roomId]);

  useChatStream(roomId, accessToken);

  const stream = useMemo(
    () =>
      (messages || []).map((msg) => ({
        id: msg.id,
        authorName: msg.author?.name || msg.authorName || 'Trader',
        roleTag: msg.author?.roleTag || msg.roleTag,
        body: msg.body,
        createdAt: msg.createdAt,
        me: Boolean(
          msg.me ||
            msg.authorId === actor?.id ||
            msg.author?.id === actor?.id
        ),
        buyIdea: /buy idea/i.test(msg.body || ''),
      })),
    [messages, actor?.id]
  );

  const activeRoom = roomList.find((room) => room.id === roomId) || roomList[0];

  const onSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !roomId) return;
    await dispatch(sendChatMessage({ roomId, body: draft.trim() }));
    setDraft('');
  };

  return (
    <div className="page page--community">
      <div className="page-head">
        <div>
          <h3>{resolveCopy('community.title')}</h3>
          <p>
            Live desk rooms ·{' '}
            <span className={`badge ${streamConnected ? 'badge--success' : 'badge--warn'}`}>
              {streamConnected ? 'Active' : 'Connecting'}
            </span>
          </p>
        </div>
      </div>

      <div className="chat">
        <div className="rooms">
          {roomList.length ? (
            roomList.map((room) => (
              <button
                key={room.id}
                type="button"
                className={`room${room.id === roomId ? ' is-active' : ''}`}
                onClick={() => dispatch(setActiveRoom(room.id))}
              >
                <strong>{room.name}</strong>
                {room.tick ? (
                  <span className={`room__tick ${room.up === false ? 'down' : 'up'}`}>{room.tick}</span>
                ) : (
                  <span>{room.meta || 'Room'}</span>
                )}
              </button>
            ))
          ) : (
            <p className="muted" style={{ padding: '0.75rem' }}>
              {loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
            </p>
          )}
        </div>

        <div className="chat-main">
          <div className="chat-head">
            <div>
              <strong>{activeRoom?.name || 'Chat'}</strong>
              <span className="tiny">
                {streamConnected ? 'SSE connected' : 'Desk room'}
              </span>
            </div>
          </div>

          <div className="msgs">
            {stream.length ? (
              stream.map((msg) => (
                <div key={msg.id} className={`msg${msg.me ? ' msg--me' : ''}`}>
                  <div className="who">
                    {msg.authorName}
                    {msg.roleTag ? <span className="role-tag">{msg.roleTag}</span> : null}
                  </div>
                  {msg.buyIdea ? <span className="badge badge--buy">BUY idea</span> : null}{' '}
                  {highlightPairs(msg.body)}
                  <div className="when">{formatRelativeTime(msg.createdAt)}</div>
                </div>
              ))
            ) : (
              <p className="muted">
                {loading ? resolveCopy('common.loading') : resolveCopy('common.noRecords')}
              </p>
            )}
          </div>

          <form className="composer" onSubmit={onSend}>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Share a level, idea, or question…"
              rows={2}
              aria-label="Message"
              disabled={!roomId}
            />
            <button className="btn--primary" type="submit" disabled={!roomId || !draft.trim()}>
              {resolveCopy('community.send')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CommunityPage;
