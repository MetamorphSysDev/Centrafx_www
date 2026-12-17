import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import clsx from 'clsx';
import Button from '@/components/common/Button';
import { TextInput } from '@/components/forms';
import {
  fetchProviders,
  followProvider,
  unfollowProvider,
} from '@/store/features/signals/signalsSlice';
import { resolveCopy } from '@/utils/helpers/copy';

/**
 * Provider discovery: search + follow/unfollow (§07).
 * Rows come from GET /signals/providers (name, followers, following, is_my_ib).
 */
function ProvidersPanel() {
  const dispatch = useDispatch();
  const { providers, providersLoading, providersError } = useSelector((state) => state.signals);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(fetchProviders(search.trim() ? { search: search.trim() } : {}));
    }, 250);
    return () => clearTimeout(timer);
  }, [dispatch, search]);

  const toggleFollow = async (provider) => {
    const id = provider.user_uuid || provider.userUuid;
    if (!id || busyId || provider.is_my_ib || provider.isMyIb) return;
    setBusyId(id);
    const thunk = provider.following ? unfollowProvider : followProvider;
    await dispatch(thunk(id));
    setBusyId(null);
  };

  return (
    <section className="tk-panel tk-providers" aria-labelledby="tk-providers-title">
      <p className="tk-eyebrow" id="tk-providers-title">{resolveCopy('signals.providers.title')}</p>
      <p className="tk-muted tk-small">{resolveCopy('signals.providers.subtitle')}</p>
      <TextInput
        label="signals.providers.search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="signals.providers.searchPlaceholder"
        hideRequiredMark
      />
      {providersError ? <p className="inline-alert inline-alert--danger">{providersError}</p> : null}
      {providersLoading && !providers.length ? (
        <p className="tk-empty">{resolveCopy('common.loading')}</p>
      ) : providers.length ? (
        <ul className="tk-providers__list">
          {providers.map((provider) => {
            const id = provider.user_uuid || provider.userUuid;
            const isIb = provider.is_my_ib || provider.isMyIb;
            const following = Boolean(provider.following);
            return (
              <li key={id} className="tk-providers__row">
                <div className="tk-providers__main">
                  <strong>{provider.name}</strong>
                  <span className="tk-muted tk-small">
                    {resolveCopy('signals.providers.meta', {
                      followers: provider.followers ?? 0,
                      signals: provider.signals_30d ?? provider.signals30d ?? 0,
                    })}
                    {isIb ? ` · ${resolveCopy('signals.providers.myIb')}` : ''}
                  </span>
                </div>
                {isIb ? (
                  <span className="tk-chip tk-chip--accent">{resolveCopy('signals.providers.myIb')}</span>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant={following ? 'outline' : 'primary'}
                    className={clsx(following && 'tk-providers__following')}
                    loading={busyId === id}
                    disabled={Boolean(busyId)}
                    onClick={() => toggleFollow(provider)}
                  >
                    {resolveCopy(following ? 'signals.providers.unfollow' : 'signals.providers.follow')}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="tk-empty">{resolveCopy('signals.providers.empty')}</p>
      )}
    </section>
  );
}

export default ProvidersPanel;
