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
import { resolveCopy } from '@/utils/helpers/copy';
import { getLocale } from '@/i18n/locale';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ChatStream from '@/components/chat/ChatStream';
import MemberPanel from '@/components/chat/MemberPanel';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { API_ROUTES, CHAT_ACTOR_TYPES } from '@/app/constants/app-constants';
import { cfxApi } from '@/utils/api/clients';
import { parseApiData } from '@/utils/helpers/api';
import { ArenaChatCard, ArenaChatStrip } from '@/pages/games/arena/ArenaBanner';
import { isArenaRoom } from '@/pages/games/arena/banner';
import { t } from '@/pages/games/arena/copy';

const PAIR_RE = /(\b(?:EURUSD|GBPUSD|XAUUSD|XAU|US500|DXY)\b(?:\s[\d.]+)?)/gi;
const PAIR_TEST = /^(EURUSD|GBPUSD|XAUUSD|XAU|US500|DXY)/i;


const KNOWN_ROLES = new Set(['admin', 'staff', 'ib', 'client', 'signal_provider']);
function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function memberAddedNotice(metadata, body) {
  if (metadata?.kind !== 'member_added') return null;
  const names = Array.isArray(metadata.memberNames)
    ? metadata.memberNames.map((name) => String(name || '').trim()).filter(Boolean)
    : [];
  const actor = String(metadata.actorName || '').trim();
  if (!actor || !names.length) return body || null;
  const locale = getLocale() === 'ar' ? 'ar' : 'en';
  const list = new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(names);
  return resolveCopy(names.length === 1 ? 'chat.memberAdded' : 'chat.membersAdded', {
    actor,
    name: names[0],
    names: list,
  });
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

function memberCountLabel(count) {
  return count === 1
    ? resolveCopy('community.memberCountOne')
    : resolveCopy('community.memberCount', { n: count });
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

function CommunityRoom() {
  const dispatch = useDispatch();
  const { accessToken, actor, actorType } = useAuth();
  const currentUserId = actor?.uuid || actor?.id;
  const {
    items: rooms,
    messages,
    activeRoomId,
    streamConnected,
    loading,
    members,
    membersLoading,
    networkUsers,
    messagesHasMore,
    messagesCursor,
    loadingOlder,
  } = useSelector((state) => state.community);
  // the member list sits beside the conversation on wide screens and opens as a panel elsewhere
  const wide = useMediaQuery('(min-width: 1280px)');
  const [membersOpen, setMembersOpen] = useState(false);
  const showMembers = wide ? !membersOpen : membersOpen; // on wide screens the toggle hides it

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
  const [telegramUrl, setTelegramUrl] = useState('');

  useEffect(() => {
    dispatch(fetchCommunity({}));
  }, [dispatch]);

  useEffect(() => {
    if (!accessToken) return undefined;
    let alive = true;
    cfxApi(accessToken)
      .get(API_ROUTES.SETTINGS_PUBLIC)
      .then((response) => {
        if (!alive) return;
        const data = parseApiData(response);
        const raw = data?.settings?.['community.telegram_url'];
        const url = typeof raw === 'string' ? raw.trim() : '';
        setTelegramUrl(url.startsWith('https://') ? url : '');
      })
      .catch(() => {
        if (alive) setTelegramUrl('');
      });
    return () => {
      alive = false;
    };
  }, [accessToken]);

  const roomList = useMemo(
    () =>
      (rooms || []).map((room) => ({
        id: room.id,
        name: room.name,
        roomType: room.roomType,
        memberCount: room.memberCount,
        meta:
          room.memberCount != null
            ? memberCountLabel(room.memberCount)
            : room.roomType === 'ib_private'
              ? resolveCopy('community.ibPrivate')
              : resolveCopy('community.group'),
      })),
    [rooms]
  );

  const roomId = activeRoomId || roomList[0]?.id;
  const activeRoom = roomList.find((room) => room.id === roomId) || roomList[0];
  const arenaRoom = isArenaRoom(activeRoom);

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
      (messages || []).map((msg) => {
        const systemText = memberAddedNotice(msg.metadata, msg.body);
        return {
          id: msg.id,
          authorName: msg.authorName || resolveCopy('chat.trader'),
          senderId: msg.senderUserId || msg.authorId,
          roleTag: msg.sender?.role || msg.author?.roleTag || msg.roleTag,
          body: msg.body,
          createdAt: msg.createdAt,
          metadata: msg.metadata || {},
          systemText,
          me: Boolean(
            msg.me
            || (currentUserId
              && msg.senderUserId
              && String(msg.senderUserId) === String(currentUserId))
          ),
          buyIdea: !systemText && /buy idea/i.test(msg.body || ''),
        };
      }),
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
  const roleLabel = (role) => (KNOWN_ROLES.has(role) ? resolveCopy(`users.role.${role}`) : role);
  const loadOlder = useCallback(() => {
    if (roomId && messagesCursor) dispatch(fetchChatMessages({ roomId, before: messagesCursor }));
  }, [dispatch, roomId, messagesCursor]);

  return (
    <div className="page page--community">
      <div className="page-head">
        <div>
          <h1 className="display display--page">{resolveCopy('community.title')}</h1>
          <p>{resolveCopy(actorType === 'ib' ? 'community.dekIb' : 'community.dek')}</p>
        </div>
        <div className="directory-actions-inline">
          {telegramUrl ? (
            <a
              className="btn btn-ghost btn-sm"
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={resolveCopy('community.telegramAria')}
            >
              {resolveCopy('community.telegramCta')}
            </a>
          ) : null}
          <Button variant="secondary" size="sm" onClick={openGroupModal}>
            {resolveCopy('community.newGroup')}
          </Button>
        </div>
      </div>

      <div className={`chat${roomList.length <= 1 ? ' chat--single-room' : ''}${showMembers && roomId ? ' chat--with-members' : ''}`}>
        <div className="rooms" aria-label={resolveCopy('community.rooms')}>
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
              <strong dir="auto">{activeRoom?.name || 'Chat'}</strong>
              <span className={`chat-head__status${streamConnected ? ' chat-head__status--live' : ''}`}>
                <span className="chat-head__dot" aria-hidden="true" />
                {resolveCopy(streamConnected ? 'community.live' : 'community.reconnecting')}
              </span>
            </div>
            {roomId ? (
              <div className="chat-head__actions">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMembersOpen((v) => !v)}
                  aria-pressed={showMembers}
                >
                  {resolveCopy('chat.membersCount', { n: activeRoom?.memberCount ?? (members || []).length })}
                </Button>
                <Button variant="ghost" size="sm" onClick={openAddModal}>
                  {resolveCopy('community.addPeople')}
                </Button>
              </div>
            ) : null}
          </div>
          {arenaRoom ? <ArenaChatStrip /> : null}

          {stream.length ? (
            <ChatStream
              roomId={roomId}
              messages={stream}
              hasMore={messagesHasMore}
              loadingOlder={loadingOlder}
              onLoadOlder={loadOlder}
              roleLabel={roleLabel}
              renderBody={(msg) => msg.metadata?.arenaCard ? (
                <ArenaChatCard card={msg.metadata.arenaCard} />
              ) : (
                <>
                  {msg.buyIdea ? <span className="badge badge--buy">{resolveCopy('community.buyIdea')}</span> : null}{' '}
                  {renderMessageBody(msg.body, msg.metadata?.mentions, currentUserId)}
                </>
              )}
            />
          ) : (
            <div className="msgs msgs--empty">
              {loading ? (
                <p className="muted">{resolveCopy('common.loading')}</p>
              ) : (
                <EmptyState compact title="community.emptyTitle" description="community.emptyBody" />
              )}
            </div>
          )}

          {arenaRoom ? (
            <p className="chat-readonly">{t('banner.room.readonly')}</p>
          ) : (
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
                        <strong>{user.displayUsername || user.displayName}</strong>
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
                aria-label={resolveCopy('community.messageLabel')}
                disabled={!roomId}
              />
            </div>
            <Button variant="primary" type="submit" disabled={!roomId || !draft.trim()}>
              {resolveCopy('community.send')}
            </Button>
          </form>
          )}
        </div>
        {showMembers && roomId ? (
          <MemberPanel
            members={members}
            loading={membersLoading}
            roleLabel={roleLabel}
            currentUserId={currentUserId}
            onClose={() => setMembersOpen(!wide)}
          />
        ) : null}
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

function CommunityPage() {
  const { actorType } = useAuth();
  if (!CHAT_ACTOR_TYPES.includes(actorType)) {
    return (
      <div className="page">
        <PageHeader title="community.title" />
        <EmptyState title="community.unavailableTitle" description="community.unavailableBody" />
      </div>
    );
  }
  return <CommunityRoom />;
}

export default CommunityPage;
