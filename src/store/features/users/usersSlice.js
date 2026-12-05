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
import { triggerSuccessNotification } from '@/store/features/notificationsSlice';

function mapUserRow(row) {
  if (!row || typeof row !== 'object') return row;
  const first = row.first_name ?? row.firstName ?? '';
  const last = row.last_name ?? row.lastName ?? '';
  const name = [first, last].filter(Boolean).join(' ').trim() || row.email || '—';
  return {
    ...row,
    id: row.uuid ?? row.id,
    name,
    email: row.email ?? '',
    status: row.account_status ?? row.accountStatus ?? row.status ?? 'pending',
    createdAt: row.created_at ?? row.createdAt ?? null,
    role: row.primary_role ?? row.primaryRole ?? '',
  };
}

export const fetchUsers = createAsyncThunk(
  'users/fetchList',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.ADMIN_USERS, { params });
      const parsed = parsePaginatedResponse(response);
      return {
        ...parsed,
        items: parsed.items.map(mapUserRow),
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchUser = createAsyncThunk(
  'users/fetchOne',
  async (uuid, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(`${API_ROUTES.ADMIN_USERS}/${uuid}`);
      return mapUserRow(parseApiData(response));
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const createUser = createAsyncThunk(
  'users/create',
  async (payload, { getState, dispatch, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(API_ROUTES.ADMIN_USERS, payload);
      dispatch(triggerSuccessNotification(MESSAGES.SAVED));
      return mapUserRow(parseApiData(response));
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const updateUserStatus = createAsyncThunk(
  'users/updateStatus',
  async ({ uuid, account_status }, { getState, dispatch, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.patch(`${API_ROUTES.ADMIN_USERS}/${uuid}/status`, {
        account_status,
      });
      dispatch(triggerSuccessNotification(MESSAGES.SAVED));
      return mapUserRow(parseApiData(response));
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

const initialState = {
  loading: false,
  detailLoading: false,
  saving: false,
  error: null,
  detailError: null,
  detailErrorStatus: null,
  items: [],
  total: 0,
  page: 1,
  pageSize: PAGE_SIZE,
  selected: null,
};

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    clearUsersError(state) {
      state.error = null;
    },
    clearSelectedUser(state) {
      state.selected = null;
      state.detailError = null;
      state.detailErrorStatus = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(fetchUser.pending, (state) => {
        state.detailLoading = true;
        state.detailError = null;
        state.detailErrorStatus = null;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selected = action.payload;
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.detailLoading = false;
        state.detailError = errorMessage(action.payload, 'users.loadError');
        state.detailErrorStatus = errorStatus(action.payload);
      })
      .addCase(createUser.pending, (state) => {
        state.saving = true;
        state.detailError = null;
      })
      .addCase(createUser.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(createUser.rejected, (state, action) => {
        state.saving = false;
        state.detailError = errorMessage(action.payload);
      })
      .addCase(updateUserStatus.pending, (state) => {
        state.saving = true;
        state.detailError = null;
      })
      .addCase(updateUserStatus.fulfilled, (state, action) => {
        state.saving = false;
        state.selected = action.payload;
      })
      .addCase(updateUserStatus.rejected, (state, action) => {
        state.saving = false;
        state.detailError = errorMessage(action.payload);
      });
  },
});

export const { clearUsersError, clearSelectedUser } = usersSlice.actions;
export default usersSlice.reducer;