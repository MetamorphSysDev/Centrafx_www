import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import {
  parseApiData,
  parsePaginatedResponse,
  toRejectedValue,
  errorMessage,
} from '@/utils/helpers/api';


export const fetchGames = createAsyncThunk(
  'games/fetchList',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.GAMES_CANDLE, { params });
      return parsePaginatedResponse(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);
export const submitCandlePrediction = createAsyncThunk(
  'games/submitCandlePrediction',
  async (payload = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const gameUuid = payload.gameUuid || payload.uuid || payload.gameId;
      const response = await api.post(`${API_ROUTES.GAMES}/${gameUuid}/play`, {
        prediction: payload.prediction,
      });
      return parseApiData(response) ?? parsePaginatedResponse(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchLeaderboard = createAsyncThunk(
  'games/fetchLeaderboard',
  async (payload = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.GAMES_LEADERBOARD, { params: payload });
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

const gamesSlice = createSlice({
  name: 'games',
  initialState,
  reducers: {
    clearGamesError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGames.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGames.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
      })
      .addCase(fetchGames.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      });
  },
});

export const { clearGamesError } = gamesSlice.actions;
export default gamesSlice.reducer;
