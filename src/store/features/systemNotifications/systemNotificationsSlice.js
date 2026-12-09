import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import {
  API_ROUTES,
  MESSAGES,
  UPLOAD_CATEGORY,
} from '@/app/constants/app-constants';
import {
  parseApiData,
  parsePaginatedResponse,
  toRejectedValue,
  errorMessage,
} from '@/utils/helpers/api';
import { triggerSuccessNotification } from '@/store/features/notificationsSlice';

function mapNotificationRow(row) {
  if (!row || typeof row !== 'object') return row;
  const metadata = row.metadata || row.payload || {};
  const readAt = row.readAt ?? row.read_at ?? null;
  const read = Boolean(readAt || row.read);
  const payload = row.payload || metadata || {};
  return {
    ...row,
    id: row.id ?? row.uuid,
    title: row.title ?? '',
    body: row.body ?? row.message ?? '',
    imageUrl: row.imageUrl ?? row.image_url ?? metadata.imageUrl ?? metadata.image_url ?? null,
    readAt,
    createdAt: row.createdAt ?? row.created_at ?? null,
    read,
    kind: row.kind || row.type || payload.source || payload.type || 'system',
    url: payload.url || metadata.url || null,
    payload,
  };
}

function isCurrentUpload(state, action) {
  return action.meta.requestId === state.currentUploadRequestId;
}

export const fetchSystemNotifications = createAsyncThunk(
  'systemNotifications/fetchList',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.NOTIFICATIONS, { params });
      const parsed = parsePaginatedResponse(response);
      return {
        ...parsed,
        items: parsed.items.map(mapNotificationRow),
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const markNotificationRead = createAsyncThunk(
  'systemNotifications/markRead',
  async (notificationId, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      await api.patch(`${API_ROUTES.NOTIFICATIONS}${notificationId}/read`);
      return notificationId;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchUnreadNotificationCount = createAsyncThunk(
  'systemNotifications/fetchUnreadCount',
  async (_params, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.NOTIFICATIONS_UNREAD_COUNT);
      const data = parseApiData(response) || {};
      return Number(data.count || 0);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const markAllNotificationsRead = createAsyncThunk(
  'systemNotifications/markAllRead',
  async (_params, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      await api.patch(API_ROUTES.NOTIFICATIONS_READ_ALL);
      return true;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const uploadNotificationImage = createAsyncThunk(
  'systemNotifications/uploadImage',
  async (file, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('category', UPLOAD_CATEGORY.NOTIFICATION_IMAGE);
      const response = await api.post(API_ROUTES.UPLOADS, formData);
      const data = parseApiData(response) || {};
      if (!data.url) {
        throw new Error('Upload did not return a URL');
      }
      return data;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const createSystemNotification = createAsyncThunk(
  'systemNotifications/create',
  async (payload, { getState, rejectWithValue, dispatch }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(API_ROUTES.SYSTEM_NOTIFICATIONS, payload);
      const data = parseApiData(response) || {};
      dispatch(triggerSuccessNotification(MESSAGES.NOTIFICATION_SENT));
      return data;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

const initialState = {
  loading: false,
  creating: false,
  uploading: false,
  error: null,
  createError: null,
  uploadError: null,
  items: [],
  total: 0,
  page: 1,
  pageSize: 15,
  unreadCount: 0,
  lastCreateResult: null,
  lastUpload: null,
  currentUploadRequestId: null,
};

const systemNotificationsSlice = createSlice({
  name: 'systemNotifications',
  initialState,
  reducers: {
    clearSystemNotificationsError(state) {
      state.error = null;
      state.createError = null;
      state.uploadError = null;
    },
    clearLastUpload(state) {
      state.lastUpload = null;
      state.uploadError = null;
      state.uploading = false;
      state.currentUploadRequestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSystemNotifications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSystemNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
        state.unreadCount = action.payload.items.filter((n) => !n.read).length;
      })
      .addCase(fetchSystemNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(markNotificationRead.fulfilled, (state, action) => {
        const id = action.payload;
        state.items = state.items.map((item) =>
          item.id === id ? { ...item, read: true, readAt: new Date().toISOString() } : item
        );
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      })
      .addCase(markNotificationRead.rejected, (state, action) => {
        state.error = errorMessage(action.payload);
      })
      .addCase(fetchUnreadNotificationCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      })
      .addCase(markAllNotificationsRead.fulfilled, (state) => {
        state.items = state.items.map((item) => ({
          ...item,
          read: true,
          readAt: item.readAt || new Date().toISOString(),
        }));
        state.unreadCount = 0;
      })
      .addCase(uploadNotificationImage.pending, (state, action) => {
        state.uploading = true;
        state.uploadError = null;
        state.currentUploadRequestId = action.meta.requestId;
      })
      .addCase(uploadNotificationImage.fulfilled, (state, action) => {
        if (!isCurrentUpload(state, action)) return;
        state.uploading = false;
        state.lastUpload = action.payload;
        state.currentUploadRequestId = null;
      })
      .addCase(uploadNotificationImage.rejected, (state, action) => {
        if (!isCurrentUpload(state, action)) return;
        state.uploading = false;
        state.uploadError = errorMessage(action.payload);
        state.lastUpload = null;
        state.currentUploadRequestId = null;
      })
      .addCase(createSystemNotification.pending, (state) => {
        state.creating = true;
        state.createError = null;
        state.lastCreateResult = null;
      })
      .addCase(createSystemNotification.fulfilled, (state, action) => {
        state.creating = false;
        state.lastCreateResult = action.payload;
      })
      .addCase(createSystemNotification.rejected, (state, action) => {
        state.creating = false;
        state.createError = errorMessage(action.payload);
      });
  },
});

export const { clearSystemNotificationsError, clearLastUpload } = systemNotificationsSlice.actions;
export default systemNotificationsSlice.reducer;
