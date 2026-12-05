import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Alert from '@/components/common/Alert';
import Loader from '@/components/common/Loader';
import StatusBadge from '@/components/common/StatusBadge';
import { TextInput, SelectField } from '@/components/forms';
import Can from '@/components/guards/Can';
import { ROUTES, PASSWORD_MIN } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import { formatDateTime } from '@/utils/helpers/date';
import { resolveCopy } from '@/utils/helpers/copy';
import {
  fetchUser,
  createUser,
  updateUserStatus,
  clearSelectedUser,
} from '@/store/features/users/usersSlice';

const PRIMARY_ROLE_OPTIONS = [
  { value: 'staff', labelKey: 'users.roleStaff' },
  { value: 'admin', labelKey: 'users.roleAdmin' },
];

const ACCOUNT_STATUS_OPTIONS = [
  { value: 'active', labelKey: 'users.statusActive' },
  { value: 'suspended', labelKey: 'users.statusSuspended' },
  { value: 'pending_verification', labelKey: 'users.statusPending' },
];

const INITIAL_CREATE_FORM = {
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  phone: '',
  primary_role: 'staff',
};

function UserFormPage() {
  const { uuid } = useParams();
  const isCreate = !uuid;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { selected, detailLoading, saving, detailError, detailErrorStatus } = useSelector(
    (state) => state.users
  );

  const [form, setForm] = useState(INITIAL_CREATE_FORM);
  const [accountStatus, setAccountStatus] = useState('active');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isCreate) {
      dispatch(fetchUser(uuid));
    }
    return () => {
      dispatch(clearSelectedUser());
    };
  }, [dispatch, isCreate, uuid]);

  useEffect(() => {
    if (!isCreate && selected) {
      setAccountStatus(selected.status || 'active');
    }
  }, [isCreate, selected]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validateCreate = () => {
    const next = {};
    if (!form.email.trim()) next.email = 'common.required';
    if (!form.first_name.trim()) next.first_name = 'common.required';
    if (!form.last_name.trim()) next.last_name = 'common.required';
    if (!form.password || form.password.length < PASSWORD_MIN) {
      next.password = 'common.required';
    }
    return next;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const validationErrors = validateCreate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const result = await dispatch(
      createUser({
        email: form.email.trim(),
        password: form.password,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim() || undefined,
        primary_role: form.primary_role,
      })
    );

    if (createUser.fulfilled.match(result)) {
      navigate(ROUTES.ADMIN_USERS);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    const result = await dispatch(updateUserStatus({ uuid, account_status: accountStatus }));
    if (updateUserStatus.fulfilled.match(result)) {
      navigate(ROUTES.ADMIN_USERS);
    }
  };

  if (!isCreate && detailLoading) {
    return <Loader fullPage />;
  }

  if (!isCreate && !detailLoading && !selected && detailErrorStatus === 404) {
    return (
      <div className="page">
        <PageHeader title="users.editTitle" />
        <div className="card page__section">
          <Alert variant="danger">{detailError}</Alert>
          <Link to={ROUTES.ADMIN_USERS} className="btn btn-secondary btn-md">
            {resolveCopy('common.back')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--form">
      <PageHeader
        title={isCreate ? 'users.createTitle' : 'users.editTitle'}
        actions={
          <Link to={ROUTES.ADMIN_USERS} className="btn btn-secondary btn-md">
            {resolveCopy('common.back')}
          </Link>
        }
      />

      <section className="page__section card">
        {detailError ? <Alert variant="danger">{detailError}</Alert> : null}

        {isCreate ? (
          <form className="form" onSubmit={handleCreate}>
            <div className="form-row">
              <TextInput
                label="users.firstName"
                name="first_name"
                value={form.first_name}
                onChange={onChange}
                required
                error={errors.first_name}
              />
              <TextInput
                label="users.lastName"
                name="last_name"
                value={form.last_name}
                onChange={onChange}
                required
                error={errors.last_name}
              />
            </div>
            <TextInput
              label="common.email"
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              required
              error={errors.email}
            />
            <TextInput
              label="users.phone"
              name="phone"
              value={form.phone}
              onChange={onChange}
            />
            <SelectField
              label="users.primaryRole"
              name="primary_role"
              value={form.primary_role}
              onChange={onChange}
              options={PRIMARY_ROLE_OPTIONS}
              placeholder="users.selectPrimaryRole"
              required
            />
            <TextInput
              label="common.password"
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              required
              error={errors.password}
            />
            <div className="form-actions">
              <Button type="button" variant="secondary" onClick={() => navigate(ROUTES.ADMIN_USERS)}>
                common.cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                common.create
              </Button>
            </div>
          </form>
        ) : selected ? (
          <>
            <div className="form-row">
              <TextInput
                label="users.firstName"
                name="first_name"
                value={selected.first_name ?? ''}
                disabled
              />
              <TextInput
                label="users.lastName"
                name="last_name"
                value={selected.last_name ?? ''}
                disabled
              />
            </div>
            <TextInput label="common.email" name="email" value={selected.email} disabled />
            <TextInput label="users.phone" name="phone" value={selected.phone || ''} disabled />
            <TextInput label="users.primaryRole" name="role" value={selected.role || ''} disabled />
            <p className="text-muted">
              <StatusBadge status={selected.status} />
              {' · '}
              {formatDateTime(selected.createdAt)}
            </p>

            <Can permission={DATA_PERMISSIONS.USER_STATUS}>
              <form className="form" onSubmit={handleStatusUpdate}>
                <SelectField
                  label="users.accountStatus"
                  name="account_status"
                  value={accountStatus}
                  onChange={(e) => setAccountStatus(e.target.value)}
                  options={ACCOUNT_STATUS_OPTIONS}
                />
                <div className="form-actions">
                  <Button type="submit" variant="primary" loading={saving}>
                    users.updateStatus
                  </Button>
                </div>
              </form>
            </Can>
          </>
        ) : null}
      </section>
    </div>
  );
}

export default UserFormPage;