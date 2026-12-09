import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import Loader from '@/components/common/Loader';
import { TextInput, Textarea, Checkbox } from '@/components/forms';
import Can from '@/components/guards/Can';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { resolveCopy } from '@/utils/helpers/copy';
import {
  groupPermissions,
  permissionGroupLabel,
  permissionLabel,
} from '@/utils/helpers/permissions';
import {
  fetchRole,
  fetchPermissionsCatalog,
  createRole,
  updateRolePermissions,
  clearSelectedRole,
} from '@/store/features/roles/rolesSlice';

const INITIAL_FORM = {
  name: '',
  description: '',
  permissionUuids: [],
};

const LABEL_ACRONYMS = new Set(['ib', 'ibs', 'sl', 'tp', 'api', 'url', 'kpi', 'id', 'pwa', 'sms']);

function mapPermissionUuid(perm) {
  return perm?.uuid ?? perm?.id;
}

/** "Ib Create" -> "IB create"; keeps known acronyms upper-case, everything else sentence case. */
function sentenceLabel(value) {
  const words = String(value || '').split(/[\s_-]+/).filter(Boolean);
  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (LABEL_ACRONYMS.has(lower)) return lower === 'ibs' ? 'IBs' : lower.toUpperCase();
      return index === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
    })
    .join(' ');
}

function GroupCheckbox({ label, selected, total, onChange }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = selected > 0 && selected < total;
  }, [selected, total]);

  return (
    <label className="form-checkbox permissions-group__all" htmlFor={id}>
      <input id={id} ref={ref} type="checkbox" checked={total > 0 && selected === total} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

function RoleFormPage() {
  const { uuid } = useParams();
  const isCreate = !uuid;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    selected,
    selectedPermissions,
    permissionsCatalog,
    detailLoading,
    catalogLoading,
    saving,
    detailError,
    detailErrorStatus,
  } = useSelector((state) => state.roles);

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [openGroups, setOpenGroups] = useState(null);

  useEffect(() => {
    dispatch(fetchPermissionsCatalog());
    if (!isCreate) {
      dispatch(fetchRole(uuid));
    }
    return () => {
      dispatch(clearSelectedRole());
    };
  }, [dispatch, isCreate, uuid]);

  useEffect(() => {
    if (!isCreate && selected) {
      setForm({
        name: selected.name || '',
        description: selected.description || '',
        permissionUuids: (selectedPermissions || []).map(mapPermissionUuid).filter(Boolean),
      });
    }
  }, [isCreate, selected, selectedPermissions]);

  const groupedPermissions = useMemo(
    () => groupPermissions(permissionsCatalog),
    [permissionsCatalog]
  );

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const togglePermission = (permId) => {
    setForm((prev) => {
      const current = prev.permissionUuids || [];
      if (current.includes(permId)) {
        return { ...prev, permissionUuids: current.filter((id) => id !== permId) };
      }
      return { ...prev, permissionUuids: [...current, permId] };
    });
  };

  const toggleCategory = (category) => {
    const categoryPerms = groupedPermissions[category] || [];
    const categoryIds = categoryPerms.map((p) => p.id);
    const allSelected = categoryIds.every((id) => form.permissionUuids.includes(id));
    setForm((prev) => {
      if (allSelected) {
        return {
          ...prev,
          permissionUuids: prev.permissionUuids.filter((id) => !categoryIds.includes(id)),
        };
      }
      return {
        ...prev,
        permissionUuids: Array.from(new Set([...prev.permissionUuids, ...categoryIds])),
      };
    });
  };

  // Until the user toggles a group, groups that already hold permissions start open.
  const isGroupOpen = (category, selectedCount) =>
    openGroups ? openGroups.has(category) : selectedCount > 0;

  const onGroupToggle = (category, isOpen) => {
    setOpenGroups((prev) => {
      if (!prev && isOpen === isGroupOpen(category, countSelected(category))) return prev;
      const base =
        prev ??
        new Set(Object.keys(groupedPermissions).filter((key) => countSelected(key) > 0));
      const next = new Set(base);
      if (isOpen) next.add(category);
      else next.delete(category);
      return next;
    });
  };

  function countSelected(category) {
    return (groupedPermissions[category] || []).filter((p) => form.permissionUuids.includes(p.id)).length;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = 'common.required';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    let result;
    if (isCreate) {
      result = await dispatch(
        createRole({
          name: form.name.trim(),
          description: form.description.trim(),
          permission_uuids: form.permissionUuids,
        })
      );
    } else {
      result = await dispatch(
        updateRolePermissions({
          uuid,
          permission_uuids: form.permissionUuids,
        })
      );
    }

    if (
      (isCreate && createRole.fulfilled.match(result)) ||
      (!isCreate && updateRolePermissions.fulfilled.match(result))
    ) {
      navigate(ROUTES.ADMIN_ROLES);
    }
  };

  if (!isCreate && detailLoading) {
    return <Loader fullPage />;
  }

  if (!isCreate && !detailLoading && !selected && detailErrorStatus === 404) {
    return (
      <div className="page">
        <PageHeader title="roles.editTitle" />
        <div className="card page__section">
          <Alert variant="danger">{detailError}</Alert>
          <Link to={ROUTES.ADMIN_ROLES} className="btn btn-secondary btn-md">
            {resolveCopy('common.back')}
          </Link>
        </div>
      </div>
    );
  }

  const hasPermissions = Object.keys(groupedPermissions).length > 0;

  return (
    <div className="page page--form">
      <PageHeader
        title={isCreate ? 'roles.createTitle' : 'roles.editTitle'}
        backTo={ROUTES.ADMIN_ROLES}
      />

      <section className="page__section card">
        {detailError ? <Alert variant="danger">{detailError}</Alert> : null}

        <form className="form" onSubmit={handleSubmit}>
          <TextInput
            label="roles.name"
            name="name"
            value={form.name}
            onChange={onChange}
            required
            disabled={!isCreate}
            error={errors.name}
          />
          <Textarea
            label="roles.description"
            name="description"
            value={form.description}
            onChange={onChange}
            rows={3}
            disabled={!isCreate}
          />

          <h2 className="form-section-title">{resolveCopy('roles.permissions')}</h2>
          {catalogLoading && !hasPermissions ? (
            <Loader />
          ) : !hasPermissions ? (
            <p className="text-muted">{resolveCopy('roles.noPermissions')}</p>
          ) : (
            <div className="permissions-grid">
              {Object.entries(groupedPermissions).map(([category, perms]) => {
                const selectedCount = perms.filter((p) => form.permissionUuids.includes(p.id)).length;
                const groupLabel = sentenceLabel(permissionGroupLabel(category, perms[0]?.categoryLabel));

                return (
                  <details
                    key={category}
                    className="permissions-group"
                    open={isGroupOpen(category, selectedCount)}
                    onToggle={(e) => onGroupToggle(category, e.currentTarget.open)}
                  >
                    <summary className="permissions-group__summary">
                      <span className="permissions-group__title">{groupLabel}</span>
                      <span className="permissions-group__count">
                        {resolveCopy('roles.groupCount', { selected: selectedCount, total: perms.length })}
                      </span>
                    </summary>
                    <div className="permissions-group__body">
                      <GroupCheckbox
                        label={resolveCopy('roles.selectGroup', { group: groupLabel })}
                        selected={selectedCount}
                        total={perms.length}
                        onChange={() => toggleCategory(category)}
                      />
                      <div className="permissions-group__items">
                        {perms.map((perm) => (
                          <Checkbox
                            key={perm.id || perm.name}
                            label={sentenceLabel(perm.actionLabel || permissionLabel(perm.name))}
                            name={perm.name}
                            checked={form.permissionUuids.includes(perm.id)}
                            onChange={() => togglePermission(perm.id)}
                          />
                        ))}
                      </div>
                    </div>
                  </details>
                );
              })}
            </div>
          )}

          <div className="form-actions role-form__actions">
            <Button type="button" variant="secondary" onClick={() => navigate(ROUTES.ADMIN_ROLES)}>
              common.cancel
            </Button>
            <Can
              permission={isCreate ? DATA_PERMISSIONS.ROLE_CREATE : DATA_PERMISSIONS.ROLE_EDIT}
              fallback={null}
            >
              <Button type="submit" variant="primary" loading={saving}>
                {isCreate ? 'common.create' : 'roles.savePermissions'}
              </Button>
            </Can>
          </div>
        </form>
      </section>
    </div>
  );
}

export default RoleFormPage;