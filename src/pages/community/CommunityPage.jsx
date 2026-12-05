import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { Textarea } from '@/components/forms';
import {
  fetchCommunity,
  fetchChatMessages,
  sendChatMessage,
  setActiveRoom,
} from '@/store/features/community/communitySlice';
import { useAuth } from '@/hooks/useAuth';
import { useChatStream } from '@/hooks/useChatStream';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';

function CommunityPage() {
  const dispatch = useDispatch();
  const { accessToken } = useAuth();
  const { items: rooms, messages, activeRoomId, streamConnected } = useSelector(
    (state) => state.community
  );
  const [draft, setDraft] = useState('');
  const roomId = activeRoomId || rooms[0]?.id;

  useEffect(() => {
    dispatch(fetchCommunity({}));
  }, [dispatch]);

  useEffect(() => {
    if (rooms.length && !activeRoomId) {
      dispatch(setActiveRoom(rooms[0].id));
    }
  }, [rooms, activeRoomId, dispatch]);

  useEffect(() => {
    if (roomId) dispatch(fetchChatMessages({ roomId }));
  }, [dispatch, roomId]);

  useChatStream(roomId, accessToken);

  const onSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !roomId) return;
    await dispatch(sendChatMessage({ roomId, body: draft.trim() }));
    setDraft('');
  };

  return (
    <div className="page page--community">
      <PageHeader title="community.title" subtitle={streamConnected ? 'status.active' : 'status.pending'} />
      <div className="community-layout">
        <aside className="card community-rooms">
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              className={room.id === roomId ? 'community-rooms__item community-rooms__item--active' : 'community-rooms__item'}
              onClick={() => dispatch(setActiveRoom(room.id))}
            >
              {room.name}
            </button>
          ))}
        </aside>
        <section className="card community-chat">
          <div className="community-chat__messages">
            {messages.map((msg) => (
              <article key={msg.id} className="community-chat__message">
                <header>
                  <strong>{msg.author?.name || msg.authorName || 'Trader'}</strong>
                  <span className="text-muted">{formatDateTime(msg.createdAt)}</span>
                </header>
                <p>{msg.body}</p>
              </article>
            ))}
          </div>
          <form className="community-chat__composer" onSubmit={onSend}>
            <Textarea
              label={null}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="community.placeholder"
              rows={3}
            />
            <Button type="submit" variant="primary">
              community.send
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default CommunityPage;