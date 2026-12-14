import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import {
  parseApiData,
  parsePaginatedResponse,
  toRejectedValue,
  errorMessage,
} from '@/utils/helpers/api';


export const fetchSignals = createAsyncThunk(
  'signals/fetchList',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.SIGNALS, { params });
      return parsePaginatedResponse(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);
export const publishSignal = createAsyncThunk(
  'signals/publishSignal',
  async (payload = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(API_ROUTES.SIGNALS_PUBLISH, payload);
      return parseApiData(response) ?? parsePaginatedResponse(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

/** Publisher lifecycle action (move SL/TP, activate, close, cancel, TP/SL reached). */
export const signalAction = createAsyncThunk(
  'signals/signalAction',
  async ({ uuid, action, ...body }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(
        `${API_ROUTES.SIGNALS}/${encodeURIComponent(uuid)}/actions`,
        { action, ...body }
      );
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchProviders = createAsyncThunk(
  'signals/fetchProviders',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.SIGNAL_PROVIDERS, { params });
      return parseApiData(response) || [];
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const followProvider = createAsyncThunk(
  'signals/followProvider',
  async (providerUserUuid, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      await api.post(API_ROUTES.SIGNAL_PROVIDER_FOLLOW(providerUserUuid));
      return { providerUserUuid, following: true };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const unfollowProvider = createAsyncThunk(
  'signals/unfollowProvider',
  async (providerUserUuid, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      await api.delete(API_ROUTES.SIGNAL_PROVIDER_FOLLOW(providerUserUuid));
      return { providerUserUuid, following: false };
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
  providers: [],
  providersLoading: false,
  providersError: null,
};

const signalsSlice = createSlice({
  name: 'signals',
  initialState,
  reducers: {
    clearSignalsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSignals.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSignals.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
      })
      .addCase(fetchSignals.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(fetchProviders.pending, (state) => {
        state.providersLoading = true;
        state.providersError = null;
      })
      .addCase(fetchProviders.fulfilled, (state, action) => {
        state.providersLoading = false;
        state.providers = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchProviders.rejected, (state, action) => {
        state.providersLoading = false;
        state.providersError = errorMessage(action.payload);
      })
      .addCase(followProvider.fulfilled, (state, action) => {
        const { providerUserUuid, following } = action.payload;
        state.providers = state.providers.map((p) => {
          if ((p.user_uuid || p.userUuid) !== providerUserUuid) return p;
          const wasFollowing = Boolean(p.following);
          const followers = Number(p.followers || 0);
          return {
            ...p,
            following,
            followers: !wasFollowing && following ? followers + 1 : followers,
          };
        });
      })
      .addCase(unfollowProvider.fulfilled, (state, action) => {
        const { providerUserUuid, following } = action.payload;
        state.providers = state.providers.map((p) => {
          if ((p.user_uuid || p.userUuid) !== providerUserUuid) return p;
          const wasFollowing = Boolean(p.following);
          const followers = Number(p.followers || 0);
          return {
            ...p,
            following,
            followers: wasFollowing && !following ? Math.max(0, followers - 1) : followers,
          };
        });
      });
  },
});

export const { clearSignalsError } = signalsSlice.actions;
export default signalsSlice.reducer;
