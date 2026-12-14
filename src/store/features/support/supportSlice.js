import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import {
  parseApiData,
  parsePaginatedResponse,
  toRejectedValue,
  errorMessage,
} from '@/utils/helpers/api';

export const fetchSupport = createAsyncThunk(
  'support/fetchList',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.SUPPORT, { params });
      return {
        ...parsePaginatedResponse(response),
        facets: response?.data?.facets || null,
        status: response?.data?.status || null,
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

/** Client/IB ticket list (same endpoint; server scopes to requester when not inbox). */
export const fetchMySupportTickets = fetchSupport;

export const createSupportTicket = createAsyncThunk(
  'support/createTicket',
  async (payload = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(API_ROUTES.SUPPORT, {
        subject: payload.subject,
        message: payload.message,
        priority: payload.priority,
      });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchSupportTicket = createAsyncThunk(
  'support/fetchTicket',
  async (ticketUuid, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(`${API_ROUTES.SUPPORT}/${encodeURIComponent(ticketUuid)}`);
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const postSupportMessage = createAsyncThunk(
  'support/postMessage',
  async ({ ticketUuid, body, isInternal = false }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(`${API_ROUTES.SUPPORT}/${encodeURIComponent(ticketUuid)}/messages`, {
        body,
        is_internal: isInternal,
      });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const patchSupportTicketStatus = createAsyncThunk(
  'support/patchStatus',
  async ({ ticketUuid, status }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.patch(`${API_ROUTES.SUPPORT}/${encodeURIComponent(ticketUuid)}`, { status });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchSupportUnreadCount = createAsyncThunk(
  'support/fetchUnreadCount',
  async (_params, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.SUPPORT_UNREAD_COUNT);
      const data = parseApiData(response) || {};
      return Number(data.count || 0);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

/** Header badge only — updates facets without replacing the inbox list. */
export const fetchSupportFacets = createAsyncThunk(
  'support/fetchFacets',
  async (_params, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.SUPPORT, { params: { page: 1, pageSize: 1 } });
      return {
        facets: response?.data?.facets || null,
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

const initialState = {
  loading: false,
  error: null,
  items: [],
  total: 0,
  page: 1,
  pageSize: 15,
  data: null,
  activeTicket: null,
  messages: [],
  ticketLoading: false,
  unreadCount: 0,
  facets: null,
  listStatus: null,
};

const supportSlice = createSlice({
  name: 'support',
  initialState,
  reducers: {
    clearSupportError(state) {
      state.error = null;
    },
    clearActiveTicket(state) {
      state.activeTicket = null;
      state.messages = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSupport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSupport.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
        state.facets = action.payload.facets;
        state.listStatus = action.payload.status;
      })
      .addCase(fetchSupport.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(createSupportTicket.rejected, (state, action) => {
        state.error = errorMessage(action.payload);
      })
      .addCase(fetchSupportTicket.pending, (state) => {
        state.ticketLoading = true;
        state.error = null;
      })
      .addCase(fetchSupportTicket.fulfilled, (state, action) => {
        state.ticketLoading = false;
        state.activeTicket = action.payload?.ticket || null;
        state.messages = action.payload?.messages || [];
        if (state.activeTicket?.requester_has_unread === false) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(fetchSupportTicket.rejected, (state, action) => {
        state.ticketLoading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(postSupportMessage.fulfilled, (state, action) => {
        if (action.payload) state.messages = [...state.messages, action.payload];
      })
      .addCase(patchSupportTicketStatus.fulfilled, (state, action) => {
        if (action.payload) state.activeTicket = action.payload;
      })
      .addCase(fetchSupportUnreadCount.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      })
      .addCase(fetchSupportFacets.fulfilled, (state, action) => {
        state.facets = action.payload.facets;
      });
  },
});

export const { clearSupportError, clearActiveTicket } = supportSlice.actions;
export default supportSlice.reducer;
