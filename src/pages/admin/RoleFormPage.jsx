import { useEffect, useMemo, useState } from 'react';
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

function mapPermissionUuid(perm) {
  return perm?.uuid ?? perm?.id;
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
        actions={
          <Link to={ROUTES.ADMIN_ROLES} className="btn btn-secondary btn-md">
            {resolveCopy('common.back')}
          </Link>
        }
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
                const categoryIds = perms.map((p) => p.id);
                const allSelected = categoryIds.every((id) => form.permissionUuids.includes(id));

                return (
                  <div key={category} className="permissions-group">
                    <h3 className="permissions-group__title">
                      <Checkbox
                        label={permissionGroupLabel(category, perms[0]?.categoryLabel)}
                        checked={allSelected}
                        onChange={() => toggleCategory(category)}
                      />
                    </h3>
                    <div className="permissions-group__items">
                      {perms.map((perm) => (
                        <Checkbox
                          key={perm.id || perm.name}
                          label={permissionLabel(perm.name) || perm.actionLabel}
                          name={perm.name}
                          checked={form.permissionUuids.includes(perm.id)}
                          onChange={() => togglePermission(perm.id)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="form-actions">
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