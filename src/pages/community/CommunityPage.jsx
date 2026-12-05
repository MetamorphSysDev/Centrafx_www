import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchCommunity,
  fetchChatMessages,
  sendChatMessage,
  setActiveRoom,
  createGroupRoom,
  fetchRoomMembers,
  addRoomMembers,
  searchNetworkUsers,
  clearNetworkUsers,
} from '@/store/features/community/communitySlice';
import { useAuth } from '@/hooks/useAuth';
import { useChatStream } from '@/hooks/useChatStream';
import { formatRelativeTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';

const PAIR_RE = /(\b(?:EURUSD|GBPUSD|XAUUSD|XAU|US500|DXY)\b(?:\s[\d.]+)?)/gi;
const PAIR_TEST = /^(EURUSD|GBPUSD|XAUUSD|XAU|US500|DXY)/i;

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderMessageBody(text, mentions = [], currentUserId) {
  const raw = String(text || '');
  const mentionLabels = (mentions || [])
    .map((m) => m.label)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  const mentionPattern = mentionLabels.length
    ? mentionLabels.map(escapeRegExp).join('|')
    : null;
  const combined = mentionPattern
    ? new RegExp(`(@(?:${mentionPattern})|\\b(?:EURUSD|GBPUSD|XAUUSD|XAU|US500|DXY)\\b(?:\\s[\\d.]+)?)`, 'gi')
    : PAIR_RE;

  const mentionByLabel = new Map(
    (mentions || []).map((m) => [String(m.label || '').toLowerCase(), m])
  );

  return raw.split(combined).map((part, index) => {
    if (!part) return null;
    if (part.startsWith('@') && mentionPattern) {
      const label = part.slice(1);
      const mention = mentionByLabel.get(label.toLowerCase());
      const isMe = mention && currentUserId && String(mention.userUuid) === String(currentUserId);
      return (
        <span
          className={`mention${isMe ? ' mention--me' : ''}`}
          key={`mention-${index}`}
        >
          {part}
        </span>
      );
    }
    if (PAIR_TEST.test(part)) {
      return (
        <span className="pair-inline" key={`pair-${index}`}>
          {part}
        </span>
      );
    }
    return <span key={`text-${index}`}>{part}</span>;
  });
}

function UserPickerList({
  users,
  selectedIds,
  onToggle,
  emptyLabel,
  excludeIds = [],
}) {
  const filtered = (users || []).filter((u) => !excludeIds.includes(u.id));
  if (!filtered.length) {
    return <p className="muted">{emptyLabel}</p>;
  }
  return (
    <ul className="chat-user-list">
      {filtered.map((user) => {
        const checked = selectedIds.includes(user.id);
        return (
          <li key={user.id}>
            <label className="chat-user-list__item">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(user.id)}
              />
              <span>
                <strong>{user.displayName || user.displayUsername || 'User'}</strong>
                <span className="tiny">{user.role || ''}</span>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function CommunityPage() {
  const dispatch = useDispatch();
  const { accessToken, actor } = useAuth();
  const currentUserId = actor?.uuid || actor?.id;
  const {
    items: rooms,
    messages,
    activeRoomId,
    streamConnected,
    loading,
    members,
    networkUsers,
  } = useSelector((state) => state.community);

  const [draft, setDraft] = useState('');
  const [pendingMentions, setPendingMentions] = useState([]);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionIndex, setMentionIndex] = useState(0);
  const textareaRef = useRef(null);

  const [groupOpen, setGroupOpen] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupSelected, setGroupSelected] = useState([]);
  const [groupSearch, setGroupSearch] = useState('');
  const [groupBusy, setGroupBusy] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [addSelected, setAddSelected] = useState([]);
  const [addSearch, setAddSearch] = useState('');
  const [addBusy, setAddBusy] = useState(false);

  useEffect(() => {
    dispatch(fetchCommunity({}));
  }, [dispatch]);

  const roomList = useMemo(
    () =>
      (rooms || []).map((room) => ({
        id: room.id,
        name: room.name,
        roomType: room.roomType,
        memberCount: room.memberCount,
        meta:
          room.memberCount != null
            ? `${room.memberCount} member${room.memberCount === 1 ? '' : 's'}`
            : room.roomType === 'ib_private'
              ? resolveCopy('community.ibPrivate')
              : resolveCopy('community.group'),
      })),
    [rooms]
  );

  const roomId = activeRoomId || roomList[0]?.id;
  const activeRoom = roomList.find((room) => room.id === roomId) || roomList[0];

  useEffect(() => {
    if (roomList.length && !activeRoomId) {
      dispatch(setActiveRoom(roomList[0].id));
    }
  }, [roomList, activeRoomId, dispatch]);

  useEffect(() => {
    if (roomId) {
      dispatch(fetchChatMessages({ roomId }));
      dispatch(fetchRoomMembers({ roomId }));
    }
  }, [dispatch, roomId]);

  useChatStream(roomId, accessToken);

  const searchNetwork = useCallback(
    (q) => {
      dispatch(searchNetworkUsers({ q, limit: 20 }));
    },
    [dispatch]
  );

  useEffect(() => {
    if (!groupOpen && !addOpen && !mentionOpen) return undefined;
    const handle = setTimeout(() => {
      const q = mentionOpen ? mentionQuery : groupOpen ? groupSearch : addSearch;
      searchNetwork(q);
    }, 200);
    return () => clearTimeout(handle);
  }, [groupOpen, addOpen, mentionOpen, groupSearch, addSearch, mentionQuery, searchNetwork]);

  const mentionCandidates = useMemo(() => {
    const q = mentionQuery.trim().toLowerCase();
    return (networkUsers || []).filter((u) => {
      if (String(u.id) === String(currentUserId)) return false;
      if (!q) return true;
      const hay = `${u.displayName || ''} ${u.displayUsername || ''} ${u.email || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [networkUsers, mentionQuery, currentUserId]);

  const stream = useMemo(
    () =>
      (messages || []).map((msg) => ({
        id: msg.id,
        authorName: msg.me ? 'You' : msg.authorName || 'Trader',
        roleTag: msg.sender?.role || msg.author?.roleTag || msg.roleTag,
        body: msg.body,
        createdAt: msg.createdAt,
        metadata: msg.metadata || {},
        me: Boolean(
          msg.me
          || (currentUserId
            && msg.senderUserId
            && String(msg.senderUserId) === String(currentUserId))
        ),
        buyIdea: /buy idea/i.test(msg.body || ''),
      })),
    [messages, currentUserId]
  );

  const detectMentionTrigger = (value, caret) => {
    const before = value.slice(0, caret);
    const match = before.match(/(^|[\s])@([^\s@]*)$/);
    if (!match) return null;
    return { query: match[2] || '', start: caret - (match[2]?.length || 0) - 1 };
  };

  const onDraftChange = (e) => {
    const value = e.target.value;
    setDraft(value);
    const caret = e.target.selectionStart ?? value.length;
    const trigger = detectMentionTrigger(value, caret);
    if (trigger) {
      setMentionOpen(true);
      setMentionQuery(trigger.query);
      setMentionIndex(0);
    } else {
      setMentionOpen(false);
      setMentionQuery('');
    }
  };

  const insertMention = (user) => {
    const el = textareaRef.current;
    const caret = el?.selectionStart ?? draft.length;
    const trigger = detectMentionTrigger(draft, caret);
    if (!trigger) return;

    const label = user.displayUsername || user.displayName || 'user';
    const before = draft.slice(0, trigger.start);
    const after = draft.slice(caret);
    const next = `${before}@${label} ${after}`;
    setDraft(next);
    setPendingMentions((prev) => {
      if (prev.some((m) => m.userUuid === user.id)) return prev;
      return [...prev, { userUuid: user.id, label }];
    });
    setMentionOpen(false);
    setMentionQuery('');
    requestAnimationFrame(() => {
      if (!el) return;
      const pos = before.length + label.length + 2;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  const onSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !roomId) return;
    const body = draft.trim();
    const mentions = pendingMentions.filter((m) =>
      body.toLowerCase().includes(`@${String(m.label).toLowerCase()}`)
    );
    await dispatch(sendChatMessage({ roomId, body, mentions }));
    setDraft('');
    setPendingMentions([]);
    setMentionOpen(false);
  };

  const onComposerKeyDown = (e) => {
    if (!mentionOpen || !mentionCandidates.length) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        onSend(e);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setMentionIndex((i) => (i + 1) % mentionCandidates.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setMentionIndex((i) => (i - 1 + mentionCandidates.length) % mentionCandidates.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      insertMention(mentionCandidates[mentionIndex] || mentionCandidates[0]);
    } else if (e.key === 'Escape') {
      setMentionOpen(false);
    }
  };

  const toggleId = (list, setList, id) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const openGroupModal = () => {
    setGroupTitle('');
    setGroupSelected([]);
    setGroupSearch('');
    setGroupOpen(true);
    dispatch(clearNetworkUsers());
    searchNetwork('');
  };

  const openAddModal = () => {
    setAddSelected([]);
    setAddSearch('');
    setAddOpen(true);
    dispatch(clearNetworkUsers());
    searchNetwork('');
    if (roomId) dispatch(fetchRoomMembers({ roomId }));
  };

  const submitCreateGroup = async () => {
    if (!groupTitle.trim()) return;
    setGroupBusy(true);
    try {
      await dispatch(
        createGroupRoom({
          title: groupTitle.trim(),
          memberUserUuids: groupSelected,
        })
      ).unwrap();
      setGroupOpen(false);
      await dispatch(fetchCommunity({}));
    } catch {
      // error surfaced via slice
    } finally {
      setGroupBusy(false);
    }
  };

  const submitAddMembers = async () => {
    if (!roomId || !addSelected.length) return;
    setAddBusy(true);
    try {
      await dispatch(addRoomMembers({ roomId, userUuids: addSelected })).unwrap();
      setAddOpen(false);
    } catch {
      // error surfaced via slice
    } finally {
      setAddBusy(false);
    }
  };

  const memberIds = (members || []).map((m) => m.id || m.userUuid);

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
        <button type="button" className="btn--primary btn--sm" onClick={openGroupModal}>
          {resolveCopy('community.newGroup')}
        </button>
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
                <span>{room.meta}</span>
              </button>
            ))
          ) : (
            <p className="muted rooms__empty">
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
                {activeRoom?.memberCount != null
                  ? ` · ${activeRoom.memberCount} ${resolveCopy('community.members').toLowerCase()}`
                  : ''}
              </span>
            </div>
            {roomId ? (
              <button type="button" className="btn--ghost btn--sm" onClick={openAddModal}>
                {resolveCopy('community.addPeople')}
              </button>
            ) : null}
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
                  {renderMessageBody(msg.body, msg.metadata?.mentions, currentUserId)}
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
            <div className="composer__input-wrap">
              {mentionOpen && mentionCandidates.length ? (
                <ul className="mention-menu" role="listbox">
                  {mentionCandidates.map((user, index) => (
                    <li key={user.id}>
                      <button
                        type="button"
                        className={`mention-menu__item${index === mentionIndex ? ' is-active' : ''}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          insertMention(user);
                        }}
                      >
                        <strong>{user.displayName}</strong>
                        <span className="tiny">{user.role}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={onDraftChange}
                onKeyDown={onComposerKeyDown}
                placeholder={resolveCopy('community.placeholder')}
                rows={2}
                aria-label="Message"
                disabled={!roomId}
              />
            </div>
            <button className="btn--primary" type="submit" disabled={!roomId || !draft.trim()}>
              {resolveCopy('community.send')}
            </button>
          </form>
        </div>
      </div>

      <Modal
        open={groupOpen}
        title="community.createGroup"
        onClose={() => setGroupOpen(false)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setGroupOpen(false)}>
              {resolveCopy('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={submitCreateGroup}
              disabled={!groupTitle.trim() || groupBusy}
            >
              {resolveCopy('community.createGroup')}
            </Button>
          </>
        )}
      >
        <div className="desk-form">
          <label className="field">
            <span>{resolveCopy('community.groupTitle')}</span>
            <input
              type="text"
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
              maxLength={120}
            />
          </label>
          <label className="field">
            <span>{resolveCopy('community.searchPeople')}</span>
            <input
              type="search"
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              placeholder={resolveCopy('community.searchPeople')}
            />
          </label>
          <UserPickerList
            users={networkUsers}
            selectedIds={groupSelected}
            onToggle={(id) => toggleId(groupSelected, setGroupSelected, id)}
            emptyLabel={resolveCopy('community.noPeople')}
            excludeIds={currentUserId ? [currentUserId] : []}
          />
        </div>
      </Modal>

      <Modal
        open={addOpen}
        title="community.addPeople"
        onClose={() => setAddOpen(false)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>
              {resolveCopy('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={submitAddMembers}
              disabled={!addSelected.length || addBusy}
            >
              {resolveCopy('community.addSelected')}
            </Button>
          </>
        )}
      >
        <div className="desk-form">
          <label className="field">
            <span>{resolveCopy('community.searchPeople')}</span>
            <input
              type="search"
              value={addSearch}
              onChange={(e) => setAddSearch(e.target.value)}
              placeholder={resolveCopy('community.searchPeople')}
            />
          </label>
          <UserPickerList
            users={networkUsers}
            selectedIds={addSelected}
            onToggle={(id) => toggleId(addSelected, setAddSelected, id)}
            emptyLabel={resolveCopy('community.noPeople')}
            excludeIds={memberIds}
          />
        </div>
      </Modal>
    </div>
  );
}

export default CommunityPage;
