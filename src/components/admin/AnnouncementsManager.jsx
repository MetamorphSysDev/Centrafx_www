import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import ResourceListPage from '@/components/pages/ResourceListPage';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Can from '@/components/guards/Can';
import AnnouncementComposer from '@/components/admin/AnnouncementComposer';
import Button from '@/components/common/Button';
import TextInput from '@/components/forms/TextInput';
import { useApiAction } from '@/hooks/useApiAction';
import { useAuth } from '@/hooks/useAuth';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { API_ROUTES } from '@/app/constants/app-constants';
import { fetchManagedAnnouncements } from '@/store/features/announcements/announcementsSlice';
import { triggerErrorNotification, triggerSuccessNotification } from '@/store/features/notificationsSlice';
import { ANNOUNCEMENT_COLUMNS, ANNOUNCEMENT_SEARCH_KEYS } from '@/pages/admin/announcementColumns';
import { resolveCopy } from '@/utils/helpers/copy';
import { cfxApi } from '@/utils/api/clients';
import { parseApiData } from '@/utils/helpers/api';
import { usePermission } from '@/hooks/usePermission';

const FILTERS = [
  { id: 'all', labelKey: 'clients.filter.all' },
  { id: 'published', labelKey: 'announcements.filter.published' },
  { id: 'draft', labelKey: 'announcements.filter.draft' },
  { id: 'pinned', labelKey: 'announcements.pinned' },
];

const path = (row, suffix = '') => `${API_ROUTES.ADMIN_ANNOUNCEMENTS}/${encodeURIComponent(row.uuid)}${suffix}`;

const TELEGRAM_SETTING_KEY = 'community.telegram_url';

/** Author workspace for announcements (§04): compose, preview audience, edit, pin, publish, delete. */
function AnnouncementsManager({ titleKey, subtitle }) {
  const dispatch = useDispatch();
  const { accessToken } = useAuth();
  const { hasPermission } = usePermission();
  const canEditSettings = hasPermission(DATA_PERMISSIONS.SETTING_EDIT);
  const [composer, setComposer] = useState({ open: false, announcement: null });
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [telegramUrl, setTelegramUrl] = useState('');
  const [telegramSaving, setTelegramSaving] = useState(false);
  const { run } = useApiAction();
  const reload = () => dispatch(fetchManagedAnnouncements({}));

  useEffect(() => {
    if (!accessToken || !canEditSettings) return undefined;
    let alive = true;
    cfxApi(accessToken)
      .get(API_ROUTES.SETTINGS_PUBLIC)
      .then((response) => {
        if (!alive) return;
        const data = parseApiData(response);
        const raw = data?.settings?.[TELEGRAM_SETTING_KEY];
        setTelegramUrl(typeof raw === 'string' ? raw : '');
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [accessToken, canEditSettings]);

  const saveTelegramUrl = async () => {
    if (!accessToken) return;
    setTelegramSaving(true);
    try {
      await cfxApi(accessToken).patch(`${API_ROUTES.SETTINGS}/${encodeURIComponent(TELEGRAM_SETTING_KEY)}`, {
        value: telegramUrl.trim(),
      });
      dispatch(triggerSuccessNotification('announcements.telegramSaved'));
    } catch (err) {
      dispatch(triggerErrorNotification(err?.response?.data?.message || err?.message || 'common.error'));
    } finally {
      setTelegramSaving(false);
    }
  };

  const act = async (method, url, body, successKey) => {
    try {
      await run(method, url, body);
      dispatch(triggerSuccessNotification(successKey));
      reload();
    } catch (err) {
      dispatch(triggerErrorNotification(err?.message || 'common.error'));
    }
  };

  const columns = useMemo(
    () => [
      ...ANNOUNCEMENT_COLUMNS.slice(0, 1),
      {
        key: 'author',
        labelKey: 'announcements.col.author',
        render: (row) =>
          row.author_role === 'ib' ? row.author_nickname || resolveCopy('announcements.author.ib') : resolveCopy('announcements.author.org'),
      },
      ...ANNOUNCEMENT_COLUMNS.slice(1),
    ],
    []
  );

  const actions = [
    {
      label: 'common.edit',
      permission: DATA_PERMISSIONS.ANNOUNCEMENT_EDIT,
      onClick: (row) => setComposer({ open: true, announcement: row }),
    },
    {
      label: 'announcements.action.pin',
      permission: DATA_PERMISSIONS.ANNOUNCEMENT_EDIT,
      show: (row) => !row.is_pinned,
      onClick: (row) => act('patch', path(row), { is_pinned: true }, 'announcements.done.pinned'),
    },
    {
      label: 'announcements.action.unpin',
      permission: DATA_PERMISSIONS.ANNOUNCEMENT_EDIT,
      show: (row) => Boolean(row.is_pinned),
      onClick: (row) => act('patch', path(row), { is_pinned: false }, 'announcements.done.unpinned'),
    },
    {
      label: 'announcements.action.publish',
      permission: DATA_PERMISSIONS.ANNOUNCEMENT_EDIT,
      show: (row) => !row.published_at,
      onClick: (row) => setComposer({ open: true, announcement: row }),
    },
    {
      label: 'announcements.action.unpublish',
      permission: DATA_PERMISSIONS.ANNOUNCEMENT_EDIT,
      show: (row) => Boolean(row.published_at),
      onClick: (row) => act('post', path(row, '/unpublish'), {}, 'announcements.done.unpublished'),
    },
    {
      label: 'common.delete', danger: true,
      permission: DATA_PERMISSIONS.ANNOUNCEMENT_DELETE,
      onClick: (row) => setConfirmDelete(row),
    },
  ];

  return (
    <>
      <ResourceListPage
        titleKey={titleKey}
        subtitle={subtitle}
        sliceKey="announcements"
        fetchAction={fetchManagedAnnouncements}
        columns={columns}
        actions={actions}
        filters={FILTERS}
        filterItem={(row, filter) =>
          filter === 'all' ||
          (filter === 'published' && Boolean(row.published_at)) ||
          (filter === 'draft' && !row.published_at) ||
          (filter === 'pinned' && Boolean(row.is_pinned))
        }
        searchKeys={[...ANNOUNCEMENT_SEARCH_KEYS, 'author_nickname']}
        emptyMessage="announcements.empty"
        hideMark
        secondaryAction={
          <Can permission={DATA_PERMISSIONS.ANNOUNCEMENT_CREATE}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setComposer({ open: true, announcement: null })}>
              {resolveCopy('announcements.compose.open')}
            </button>
          </Can>
        }
      />
      {canEditSettings ? (
        <section className="plane settings-grid__section announcements-telegram" aria-labelledby="telegram-url-title">
          <h2 id="telegram-url-title" className="section-head__title">{resolveCopy('announcements.telegramUrl')}</h2>
          <p id="telegram-url-help" className="tiny">{resolveCopy('announcements.telegramUrlHelp')}</p>
          <div className="directory-actions-inline announcements-telegram__row">
            <TextInput
              aria-labelledby="telegram-url-title"
              aria-describedby="telegram-url-help"
              name="telegram_url"
              value={telegramUrl}
              onChange={(e) => setTelegramUrl(e.target.value)}
              placeholder="announcements.telegramUrlPlaceholder"
              maxLength={2048}
            />
            <Button type="button" variant="secondary" size="sm" loading={telegramSaving} onClick={saveTelegramUrl}>
              {resolveCopy('settings.save')}
            </Button>
          </div>
        </section>
      ) : null}
      <AnnouncementComposer
        open={composer.open}
        announcement={composer.announcement}
        onClose={() => setComposer({ open: false, announcement: null })}
        onSaved={(published) => {
          setComposer({ open: false, announcement: null });
          dispatch(triggerSuccessNotification(published ? 'announcements.done.published' : 'announcements.done.saved'));
          reload();
        }}
      />
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="common.delete"
        message={resolveCopy('announcements.confirm.delete', { title: confirmDelete?.title || '' })}
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          const row = confirmDelete;
          setConfirmDelete(null);
          await act('delete', path(row), undefined, 'announcements.done.deleted');
        }}
      />
    </>
  );
}

export default AnnouncementsManager;
