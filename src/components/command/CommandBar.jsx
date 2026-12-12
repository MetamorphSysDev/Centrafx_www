import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import clsx from 'clsx';
import { useVisibleNavGroups } from '@/hooks/useNavGroups';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { useTheme } from '@/hooks/useTheme';
import { useLocale } from '@/i18n/useLocale';
import NavIcon from '@/components/icons/NavIcon';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES, ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { resolveCopy } from '@/utils/helpers/copy';

export const OPEN_COMMAND_EVENT = 'tikker:open-command';
const RECENT_KEY = 'tikker.command.recent';
const INSTRUMENTS = ['XAUUSD', 'XAGUSD', 'USOIL', 'NAS100', 'US30'];

/** Lowercase, accent- and diacritic-free text for matching in English and Arabic. */
function fold(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '')
    .toLowerCase();
}

/** Scores how well `query` matches `text`: prefix of a word beats a substring beats in-order letters. */
function score(text, query) {
  const t = fold(text);
  const q = fold(query).trim();
  if (!q) return 1;
  if (t.startsWith(q)) return 100;
  if (t.split(/\s+/).some((word) => word.startsWith(q))) return 80;
  if (t.includes(q)) return 60;
  // loose in-order letters only inside one word, and only once the query is long enough to mean it
  if (q.length < 4) return 0;
  let i = 0;
  return t.split(/\s+/).some((word) => {
    i = 0;
    for (const ch of word) if (ch === q[i]) i += 1;
    return i === q.length;
  })
    ? 20
    : 0;
}

function readRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 5);
  } catch {
    return [];
  }
}

function pushRecent(item) {
  if (!item.path) return;
  const next = [{ path: item.path, labelKey: item.labelKey, label: item.label, icon: item.icon }, ...readRecent().filter((r) => r.path !== item.path)];
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next.slice(0, 5)));
  } catch {
    /* storage can be unavailable */
  }
}

function rowsOf(body) {
  const data = body?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

/**
 * The command bar: Ctrl/⌘ K from anywhere. Jump to any page, run an action, or find a client,
 * an IB or a support ticket by name, email or number. Arrow keys move, Enter opens, Esc closes.
 */
function CommandBar({ onToggleSidebar }) {
  const navigate = useNavigate();
  const groups = useVisibleNavGroups();
  const { actorType, isAdmin } = useAuth();
  const { hasPermission } = usePermission();
  const { toggleTheme, isLight } = useTheme();
  const { toggle: toggleLocale, locale } = useLocale();
  const token = useSelector((state) => state.auth.data?.accessToken);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [remote, setRemote] = useState({ q: '', clients: [], ibs: [], tickets: [], loading: false });
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const returnFocus = useRef(null);

  const isStaff = isAdmin || actorType === 'admin' || actorType === 'staff';
  const isIb = actorType === 'ib' || actorType === 'signal_provider';

  // open: Ctrl/⌘ K anywhere, or the header's search button
  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const onOpen = () => setOpen(true);
    document.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_COMMAND_EVENT, onOpen);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_COMMAND_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement;
      setQuery('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
      returnFocus.current?.focus?.();
    }
    return () => document.body.classList.remove('modal-open');
  }, [open]);

  // people and tickets come from the server, a beat after typing stops
  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) {
      setRemote((prev) => (prev.q ? { q: '', clients: [], ibs: [], tickets: [], loading: false } : prev));
      return undefined;
    }
    let alive = true;
    setRemote((prev) => ({ ...prev, loading: true }));
    const id = setTimeout(async () => {
      const api = cfxApi(token);
      const canClients = isStaff || isIb;
      const [clients, ibs, tickets] = await Promise.allSettled([
        canClients ? api.get(isStaff ? API_ROUTES.ADMIN_CLIENTS : API_ROUTES.IB_CLIENTS, { params: { search: q, page: 1, pageSize: 5 } }) : null,
        isStaff ? api.get(API_ROUTES.ADMIN_IBS, { params: { search: q, page: 1, pageSize: 4 } }) : null,
        api.get(API_ROUTES.SUPPORT, { params: { q, status: 'all', page: 1, pageSize: 5 } }),
      ]);
      if (!alive) return;
      setRemote({
        q,
        loading: false,
        clients: clients.status === 'fulfilled' && clients.value ? rowsOf(clients.value.data) : [],
        ibs: ibs.status === 'fulfilled' && ibs.value ? rowsOf(ibs.value.data) : [],
        tickets: tickets.status === 'fulfilled' && tickets.value ? rowsOf(tickets.value.data) : [],
      });
    }, 220);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [query, open, token, isStaff, isIb]);

  const sections = useMemo(() => {
    const q = query.trim();
    const out = [];

    if (!q) {
      const recent = readRecent();
      if (recent.length) {
        out.push({
          id: 'recent',
          titleKey: 'command.recent',
          items: recent.map((r) => ({ ...r, id: `r-${r.path}`, kind: 'page', label: r.labelKey ? resolveCopy(r.labelKey) : r.label })),
        });
      }
    }

    const pages = groups
      .flatMap((group) => group.items.map((item) => ({
        id: `p-${item.path}`,
        kind: 'page',
        path: item.path,
        icon: item.icon,
        labelKey: item.labelKey,
        label: resolveCopy(item.labelKey),
        hint: resolveCopy(group.titleKey),
      })))
      .map((item) => ({ ...item, s: Math.max(score(item.label, q), score(item.hint, q) * 0.5) }))
      .filter((item) => item.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, q ? 6 : 8);
    if (pages.length) out.push({ id: 'pages', titleKey: 'command.pages', items: pages });

    const actions = [
      isIb && hasPermission(DATA_PERMISSIONS.SIGNAL_CREATE)
        ? { id: 'a-signal', labelKey: 'command.newSignal', icon: 'signal', path: ROUTES.IB_SIGNALS_DESK }
        : null,
      isIb ? { id: 'a-invite', labelKey: 'command.inviteClient', icon: 'client', path: ROUTES.IB_INVITATIONS } : null,
      isStaff ? { id: 'a-invite-admin', labelKey: 'command.inviteSomeone', icon: 'client', path: ROUTES.ADMIN_INVITATIONS } : null,
      isStaff ? { id: 'a-needs', labelKey: 'command.needsReply', icon: 'support', path: `${ROUTES.ADMIN_SUPPORT}?status=needs_reply` } : null,
      !isStaff ? { id: 'a-ticket', labelKey: 'command.newRequest', icon: 'support', path: isIb ? ROUTES.IB_SUPPORT : ROUTES.SUPPORT } : null,
      { id: 'a-lang', labelKey: locale === 'ar' ? 'command.toEnglish' : 'command.toArabic', icon: 'globe', run: toggleLocale },
      { id: 'a-theme', labelKey: isLight ? 'theme.toDark' : 'theme.toLight', icon: 'settings', run: toggleTheme },
      onToggleSidebar ? { id: 'a-sidebar', labelKey: 'command.toggleSidebar', icon: 'menu', run: onToggleSidebar, kbd: '[' } : null,
    ]
      .filter(Boolean)
      .map((item) => ({ ...item, kind: 'action', label: resolveCopy(item.labelKey) }))
      .map((item) => ({ ...item, s: score(item.label, q) }))
      .filter((item) => item.s > 0)
      .sort((a, b) => b.s - a.s);
    if (actions.length) out.push({ id: 'actions', titleKey: 'command.actions', items: actions.slice(0, q ? 5 : 4) });

    if (q) {
      const instruments = INSTRUMENTS.map((code) => {
        const short = resolveCopy(`instrument.short.${code}`);
        return { id: `i-${code}`, kind: 'instrument', code, label: short === `instrument.short.${code}` ? code : `${short} · ${code}`, path: `${ROUTES.MARKETS}/${code}`, icon: 'candles' };
      })
        .map((item) => ({ ...item, s: score(item.label, q) }))
        .filter((item) => item.s > 0);
      if (instruments.length) out.push({ id: 'instruments', titleKey: 'command.instruments', items: instruments });
    }

    if (q.length >= 2 && remote.q === q) {
      const clientPath = isStaff ? ROUTES.ADMIN_CLIENTS : ROUTES.IB_MY_CLIENTS;
      const clients = remote.clients.map((row) => {
        const name = [row.first_name ?? row.firstName, row.last_name ?? row.lastName].filter(Boolean).join(' ') || row.email;
        return { id: `c-${row.uuid ?? row.id}`, kind: 'person', label: name, hint: row.email, icon: 'client', path: `${clientPath}?q=${encodeURIComponent(row.email || name)}` };
      });
      if (clients.length) out.push({ id: 'clients', titleKey: 'command.clients', items: clients });
      const ibs = remote.ibs.map((row) => ({
        id: `b-${row.uuid ?? row.id}`,
        kind: 'person',
        label: row.nickname || [row.first_name, row.last_name].filter(Boolean).join(' '),
        hint: row.email,
        icon: 'ib',
        path: `${ROUTES.ADMIN_IBS}?q=${encodeURIComponent(row.nickname || row.email || '')}`,
      }));
      if (ibs.length) out.push({ id: 'ibs', titleKey: 'command.ibs', items: ibs });
      const ticketBase = isStaff ? ROUTES.ADMIN_SUPPORT : isIb ? ROUTES.IB_SUPPORT : ROUTES.SUPPORT;
      const tickets = remote.tickets.map((row) => ({
        id: `t-${row.uuid}`,
        kind: 'ticket',
        label: row.subject || resolveCopy('support.untitled'),
        hint: [`#${String(row.uuid).slice(0, 8)}`, isStaff ? row.requester_name : null, resolveCopy(`status.${row.status}`)].filter(Boolean).join(' · '),
        icon: 'support',
        path: `${ticketBase}/${row.uuid}`,
      }));
      if (tickets.length) out.push({ id: 'tickets', titleKey: 'command.tickets', items: tickets });
    }
    return out;
  }, [query, groups, remote, isIb, isStaff, hasPermission, locale, isLight, toggleLocale, toggleTheme, onToggleSidebar]);

  const flat = useMemo(() => sections.flatMap((section) => section.items), [sections]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const run = useCallback(
    (item) => {
      if (!item) return;
      setOpen(false);
      if (item.run) {
        item.run();
        return;
      }
      if (item.kind === 'page') pushRecent(item);
      navigate(item.path);
    },
    [navigate]
  );

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => (flat.length ? (i + 1) % flat.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => (flat.length ? (i - 1 + flat.length) % flat.length : 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(flat[active]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    }
  };

  if (!open) return null;

  let index = -1;
  const q = query.trim();
  return (
    <div className="cmd" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="cmd__panel" role="dialog" aria-modal="true" aria-label={resolveCopy('command.title')}>
        <div className="cmd__field">
          <svg viewBox="0 0 20 20" aria-hidden="true" className="cmd__icon">
            <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="m14 14 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            className="cmd__input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={resolveCopy(isStaff ? 'command.placeholderStaff' : isIb ? 'command.placeholderIb' : 'command.placeholder')}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-list"
            aria-activedescendant={flat[active] ? `cmd-${flat[active].id}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          {remote.loading ? <span className="cmd__spinner" aria-hidden="true" /> : null}
          <button type="button" className="cmd__esc" onClick={() => setOpen(false)} aria-label={resolveCopy('command.close')}>
            <kbd>Esc</kbd>
            <span className="cmd__esc-text">{resolveCopy('command.close')}</span>
          </button>
        </div>

        <div className="cmd__list" id="cmd-list" role="listbox" ref={listRef}>
          {sections.map((section) => (
            <div key={section.id} className="cmd__section" role="group" aria-label={resolveCopy(section.titleKey)}>
              <p className="cmd__section-title">{resolveCopy(section.titleKey)}</p>
              {section.items.map((item) => {
                index += 1;
                const i = index;
                return (
                  <div
                    key={item.id}
                    id={`cmd-${item.id}`}
                    role="option"
                    aria-selected={i === active}
                    className={clsx('cmd__item', i === active && 'cmd__item--active')}
                    onMouseMove={() => i !== active && setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => run(item)}
                  >
                    <span className="cmd__item-icon" aria-hidden="true">
                      <NavIcon name={item.icon || 'arrow'} />
                    </span>
                    <span className="cmd__item-label" dir="auto">{item.label}</span>
                    {item.hint ? <span className="cmd__item-hint" dir="auto">{item.hint}</span> : null}
                    {item.kbd ? <kbd className="cmd__kbd">{item.kbd}</kbd> : null}
                    <span className="cmd__item-enter" aria-hidden="true">↵</span>
                  </div>
                );
              })}
            </div>
          ))}
          {!flat.length ? (
            <p className="cmd__empty">
              {remote.loading || (q.length >= 2 && remote.q !== q)
                ? resolveCopy('command.searching')
                : resolveCopy('command.noResults', { q })}
            </p>
          ) : null}
        </div>

        <footer className="cmd__foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> {resolveCopy('command.move')}</span>
          <span><kbd>↵</kbd> {resolveCopy('command.open')}</span>
          <span><kbd>Esc</kbd> {resolveCopy('command.close')}</span>
        </footer>
      </div>
    </div>
  );
}

export default CommandBar;
