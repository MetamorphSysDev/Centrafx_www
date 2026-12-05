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

const initialState = {
  loading: false,
  error: null,
  items: [],
  total: 0,
  page: 1,
  pageSize: 15,
  data: null,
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
      });
  },
});

export const { clearSignalsError } = signalsSlice.actions;
export default signalsSlice.reducer;
