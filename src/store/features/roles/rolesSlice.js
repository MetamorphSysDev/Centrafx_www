import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES, MESSAGES, PAGE_SIZE } from '@/app/constants/app-constants';
import {
  parseApiData,
  parsePaginatedResponse,
  toRejectedValue,
  errorMessage,
  errorStatus,
} from '@/utils/helpers/api';
import { flattenPermissions } from '@/utils/helpers/permissions';
import { triggerSuccessNotification } from '@/store/features/notificationsSlice';

const SYSTEM_ROLE_NAMES = new Set([
  'admin',
  'staff',
  'ib',
  'client',
  'signal provider',
  'signal_provider',
]);

function roleSlug(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

function mapRoleRow(row) {
  if (!row || typeof row !== 'object') return row;
  const name = row.name ?? '';
  const slug = roleSlug(name);
  const isSystem =
    Boolean(row.is_system_admin)
    || SYSTEM_ROLE_NAMES.has(String(name).trim().toLowerCase())
    || SYSTEM_ROLE_NAMES.has(slug);
  return {
    ...row,
    id: row.uuid ?? row.id,
    name,
    slug,
    description: row.description ?? '',
    isSystem,
    permissionCount: Number(row.permission_count ?? row.permissionCount ?? 0),
    userCount: Number(row.user_count ?? row.userCount ?? 0),
    status: 'active',
    createdAt: row.created_at ?? row.createdAt ?? null,
  };
}

export const fetchRoles = createAsyncThunk(
  'roles/fetchList',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.ADMIN_ROLES, { params });
      const parsed = parsePaginatedResponse(response);
      return {
        ...parsed,
        items: parsed.items.map(mapRoleRow),
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchRole = createAsyncThunk(
  'roles/fetchOne',
  async (uuid, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(`${API_ROUTES.ADMIN_ROLES}/${uuid}`);
      const data = parseApiData(response) || {};
      const role = mapRoleRow(data.role ?? data);
      const permissions = Array.isArray(data.permissions) ? data.permissions : [];
      return { role, permissions };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchPermissionsCatalog = createAsyncThunk(
  'roles/fetchPermissionsCatalog',
  async (_arg, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(`${API_ROUTES.ADMIN_ROLES}/permissions`);
      return flattenPermissions(parseApiData(response));
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const createRole = createAsyncThunk(
  'roles/create',
  async ({ name, description, permission_uuids }, { getState, dispatch, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(API_ROUTES.ADMIN_ROLES, {
        name,
        description,
        permission_uuids,
      });
      dispatch(triggerSuccessNotification(MESSAGES.SAVED));
      return mapRoleRow(parseApiData(response));
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const updateRolePermissions = createAsyncThunk(
  'roles/updatePermissions',
  async ({ uuid, permission_uuids }, { getState, dispatch, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      await api.put(`${API_ROUTES.ADMIN_ROLES}/${uuid}/permissions`, {
        permission_uuids,
      });
      dispatch(triggerSuccessNotification(MESSAGES.SAVED));
      return { uuid, permission_uuids };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

const initialState = {
  loading: false,
  detailLoading: false,
  catalogLoading: false,
  saving: false,
  error: null,
  detailError: null,
  detailErrorStatus: null,
  items: [],
  total: 0,
  page: 1,
  pageSize: PAGE_SIZE,
  selected: null,
  selectedPermissions: [],
  permissionsCatalog: [],
};

const rolesSlice = createSlice({
  name: 'roles',
  initialState,
  reducers: {
    clearRolesError(state) {
      state.error = null;
    },
    clearSelectedRole(state) {
      state.selected = null;
      state.selectedPermissions = [];
      state.detailError = null;
      state.detailErrorStatus = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoles.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
      })
      .addCase(fetchRoles.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(fetchRole.pending, (state) => {
        state.detailLoading = true;
        state.detailError = null;
        state.detailErrorStatus = null;
      })
      .addCase(fetchRole.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selected = action.payload.role;
        state.selectedPermissions = action.payload.permissions;
      })
      .addCase(fetchRole.rejected, (state, action) => {
        state.detailLoading = false;
        state.detailError = errorMessage(action.payload, 'roles.loadError');
        state.detailErrorStatus = errorStatus(action.payload);
      })
      .addCase(fetchPermissionsCatalog.pending, (state) => {
        state.catalogLoading = true;
      })
      .addCase(fetchPermissionsCatalog.fulfilled, (state, action) => {
        state.catalogLoading = false;
        state.permissionsCatalog = action.payload;
      })
      .addCase(fetchPermissionsCatalog.rejected, (state, action) => {
        state.catalogLoading = false;
        state.detailError = errorMessage(action.payload);
      })
      .addCase(createRole.pending, (state) => {
        state.saving = true;
        state.detailError = null;
      })
      .addCase(createRole.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(createRole.rejected, (state, action) => {
        state.saving = false;
        state.detailError = errorMessage(action.payload);
      })
      .addCase(updateRolePermissions.pending, (state) => {
        state.saving = true;
        state.detailError = null;
      })
      .addCase(updateRolePermissions.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(updateRolePermissions.rejected, (state, action) => {
        state.saving = false;
        state.detailError = errorMessage(action.payload);
      });
  },
});

export const { clearRolesError, clearSelectedRole } = rolesSlice.actions;
export default rolesSlice.reducer;