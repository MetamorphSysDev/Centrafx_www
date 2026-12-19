import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import {
  parseApiData,
  parsePaginatedResponse,
  toRejectedValue,
  errorMessage,
} from '@/utils/helpers/api';

export const fetchGamesCatalog = createAsyncThunk(
  'games/fetchCatalog',
  async (_arg, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).get(API_ROUTES.GAMES);
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchGamesStats = createAsyncThunk(
  'games/fetchStats',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).get(API_ROUTES.GAMES_STATS, {
        params: {
          gameKey: params.gameKey || undefined,
          monthKey: params.monthKey || undefined,
        },
      });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchGamesLeaderboard = createAsyncThunk(
  'games/fetchLeaderboard',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).get(API_ROUTES.GAMES_LEADERBOARD, {
        params: {
          page: params.page || 1,
          pageSize: params.pageSize || 20,
        },
      });
      const data = parseApiData(response) || {};
      const body = response?.data || {};
      return {
        monthKey: data.monthKey || null,
        items: Array.isArray(data.items) ? data.items : [],
        currentUser: data.currentUser || null,
        total: Number(body.total ?? data.total ?? 0) || 0,
        page: Number(body.page ?? 1) || 1,
        pageSize: Number(body.pageSize ?? 20) || 20,
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchGamesHistory = createAsyncThunk(
  'games/fetchHistory',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).get(API_ROUTES.GAMES_HISTORY, {
        params: {
          gameKey: params.gameKey || undefined,
          difficulty: params.difficulty || undefined,
          page: params.page || 1,
          pageSize: params.pageSize || 20,
        },
      });
      return parsePaginatedResponse(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const resumeCandleSession = createAsyncThunk(
  'games/resumeCandle',
  async (_arg, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).get(API_ROUTES.GAMES_CANDLE_RESUME);
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const startCandleSession = createAsyncThunk(
  'games/startCandle',
  async ({ difficulty }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_CANDLE_START, { difficulty });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const submitCandleSession = createAsyncThunk(
  'games/submitCandle',
  async ({ sessionUuid, direction }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_CANDLE_SUBMIT(sessionUuid), {
        direction,
      });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const expireCandleSession = createAsyncThunk(
  'games/expireCandle',
  async ({ sessionUuid }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_CANDLE_EXPIRE(sessionUuid), {});
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const resumeTrapSession = createAsyncThunk(
  'games/resumeTrap',
  async (_arg, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).get(API_ROUTES.GAMES_TRAP_RESUME);
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const startTrapSession = createAsyncThunk(
  'games/startTrap',
  async ({ difficulty }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_TRAP_START, { difficulty });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const submitTrapSession = createAsyncThunk(
  'games/submitTrap',
  async ({ sessionUuid, answer }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_TRAP_SUBMIT(sessionUuid), {
        answer,
      });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const expireTrapSession = createAsyncThunk(
  'games/expireTrap',
  async ({ sessionUuid }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_TRAP_EXPIRE(sessionUuid), {});
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const resumeSniperSession = createAsyncThunk(
  'games/resumeSniper',
  async (_arg, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).get(API_ROUTES.GAMES_SNIPER_RESUME);
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const startSniperSession = createAsyncThunk(
  'games/startSniper',
  async ({ difficulty }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_SNIPER_START, { difficulty });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const submitSniperSession = createAsyncThunk(
  'games/submitSniper',
  async ({ sessionUuid, trade }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_SNIPER_SUBMIT(sessionUuid), {
        side: trade.side,
        entry: trade.entry,
        stopLoss: trade.stopLoss,
        takeProfit: trade.takeProfit,
      });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const expireSniperSession = createAsyncThunk(
  'games/expireSniper',
  async ({ sessionUuid }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_SNIPER_EXPIRE(sessionUuid), {});
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const abandonSniperRun = createAsyncThunk(
  'games/abandonSniperRun',
  async ({ runUuid }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const response = await cfxApi(token).post(API_ROUTES.GAMES_SNIPER_ABANDON(runUuid), {});
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

const initialState = {
  catalog: { loading: false, error: null, games: [], monthlyBalance: null },
  stats: { loading: false, error: null, data: null },
  leaderboard: {
    loading: false,
    error: null,
    monthKey: null,
    items: [],
    currentUser: null,
    total: 0,
    page: 1,
    pageSize: 20,
  },
  history: {
    loading: false,
    error: null,
    items: [],
    total: 0,
    page: 1,
    pageSize: 20,
  },
  session: {
    loading: false,
    submitting: false,
    error: null,
    errorCode: null,
    difficulty: null,
    session: null,
    scenario: null,
    rules: null,
    lastResult: null,
    overlayOpen: false,
    // Chart Sniper only: active or latest run, its last settled round, and the 422 field.
    run: null,
    lastRound: null,
    fieldError: null,
  },
};

function applyOpenSession(state, payload) {
  const open = payload?.session || payload?.openSession || null;
  state.session.session = open;
  state.session.scenario = payload?.scenario || null;
  state.session.rules = payload?.rules || null;
  if (open?.difficulty) state.session.difficulty = open.difficulty;
}

function normalizeSettlePayload(payload) {
  if (!payload) return null;
  // resume lastExpiredResult is mapped as a bare result; settle responses wrap `{ result }`.
  if (payload.result) return payload;
  if (payload.outcome != null || payload.reveal != null) {
    return { result: payload, playerStats: null, monthlyBalance: null };
  }
  return payload;
}

function applySettle(state, payload) {
  const settle = normalizeSettlePayload(payload);
  state.session.lastResult = settle;
  state.session.overlayOpen = Boolean(settle?.result);
  state.session.session = settle?.session || null;
  // Keep public scenario so the overlay can still render visible candles + reveal.
}

const gamesSlice = createSlice({
  name: 'games',
  initialState,
  reducers: {
    clearGamesError(state) {
      state.catalog.error = null;
      state.stats.error = null;
      state.leaderboard.error = null;
      state.history.error = null;
      state.session.error = null;
      state.session.errorCode = null;
    },
    setDifficultyDraft(state, action) {
      state.session.difficulty = action.payload || null;
    },
    closeResultOverlay(state) {
      state.session.overlayOpen = false;
    },
    openResultOverlay(state) {
      state.session.overlayOpen = true;
    },
    clearActiveRound(state) {
      state.session.session = null;
      state.session.scenario = null;
      state.session.rules = null;
      state.session.submitting = false;
      state.session.loading = false;
      state.session.error = null;
      state.session.errorCode = null;
      state.session.fieldError = null;
    },
    showLastRoundResult(state) {
      const last = state.session.lastRound;
      if (!last?.result) return;
      state.session.lastResult = { result: last.result, playerStats: null, monthlyBalance: null };
      state.session.overlayOpen = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGamesCatalog.pending, (state) => {
        state.catalog.loading = true;
        state.catalog.error = null;
      })
      .addCase(fetchGamesCatalog.fulfilled, (state, action) => {
        state.catalog.loading = false;
        state.catalog.games = action.payload?.games || [];
        state.catalog.monthlyBalance = action.payload?.monthlyBalance || null;
      })
      .addCase(fetchGamesCatalog.rejected, (state, action) => {
        state.catalog.loading = false;
        state.catalog.error = errorMessage(action.payload);
      })
      .addCase(fetchGamesStats.pending, (state) => {
        state.stats.loading = true;
        state.stats.error = null;
      })
      .addCase(fetchGamesStats.fulfilled, (state, action) => {
        state.stats.loading = false;
        state.stats.data = action.payload;
      })
      .addCase(fetchGamesStats.rejected, (state, action) => {
        state.stats.loading = false;
        state.stats.error = errorMessage(action.payload);
      })
      .addCase(fetchGamesLeaderboard.pending, (state) => {
        state.leaderboard.loading = true;
        state.leaderboard.error = null;
      })
      .addCase(fetchGamesLeaderboard.fulfilled, (state, action) => {
        state.leaderboard.loading = false;
        state.leaderboard.monthKey = action.payload.monthKey;
        state.leaderboard.items = action.payload.items;
        state.leaderboard.currentUser = action.payload.currentUser;
        state.leaderboard.total = action.payload.total;
        state.leaderboard.page = action.payload.page;
        state.leaderboard.pageSize = action.payload.pageSize;
      })
      .addCase(fetchGamesLeaderboard.rejected, (state, action) => {
        state.leaderboard.loading = false;
        state.leaderboard.error = errorMessage(action.payload);
      })
      .addCase(fetchGamesHistory.pending, (state) => {
        state.history.loading = true;
        state.history.error = null;
      })
      .addCase(fetchGamesHistory.fulfilled, (state, action) => {
        state.history.loading = false;
        state.history.items = action.payload.items;
        state.history.total = action.payload.total;
        state.history.page = action.payload.page;
        state.history.pageSize = action.payload.pageSize;
      })
      .addCase(fetchGamesHistory.rejected, (state, action) => {
        state.history.loading = false;
        state.history.error = errorMessage(action.payload);
      })
      .addCase(resumeCandleSession.pending, (state) => {
        state.session.loading = true;
        state.session.error = null;
        state.session.errorCode = null;
      })
      .addCase(resumeCandleSession.fulfilled, (state, action) => {
        state.session.loading = false;
        if (action.payload?.openSession) {
          applyOpenSession(state, action.payload);
        } else {
          state.session.session = null;
          const expired = normalizeSettlePayload(action.payload?.lastExpiredResult);
          if (expired?.result) {
            state.session.lastResult = expired;
            state.session.overlayOpen = true;
          }
          // Keep scenario/rules while the result popup is open so its chart still renders.
          if (!state.session.overlayOpen) {
            state.session.scenario = null;
            state.session.rules = null;
          }
        }
      })
      .addCase(resumeCandleSession.rejected, (state, action) => {
        state.session.loading = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      })
      .addCase(startCandleSession.pending, (state) => {
        state.session.loading = true;
        state.session.error = null;
        state.session.errorCode = null;
        state.session.overlayOpen = false;
        state.session.lastResult = null;
      })
      .addCase(startCandleSession.fulfilled, (state, action) => {
        state.session.loading = false;
        applyOpenSession(state, action.payload);
        if (action.payload?.previouslyExpired?.result) {
          // Prefer the new open session; do not force overlay over a fresh round.
        }
      })
      .addCase(startCandleSession.rejected, (state, action) => {
        state.session.loading = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      })
      .addCase(submitCandleSession.pending, (state) => {
        state.session.submitting = true;
        state.session.error = null;
      })
      .addCase(submitCandleSession.fulfilled, (state, action) => {
        state.session.submitting = false;
        applySettle(state, action.payload);
      })
      .addCase(submitCandleSession.rejected, (state, action) => {
        state.session.submitting = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      })
      .addCase(expireCandleSession.pending, (state) => {
        state.session.submitting = true;
        state.session.error = null;
      })
      .addCase(expireCandleSession.fulfilled, (state, action) => {
        state.session.submitting = false;
        applySettle(state, action.payload);
      })
      .addCase(expireCandleSession.rejected, (state, action) => {
        state.session.submitting = false;
        // 409 grace is handled silently in the page — keep error off-screen unless other codes.
        const status = action.payload?.status;
        if (status !== 409) {
          state.session.error = errorMessage(action.payload);
          state.session.errorCode = action.payload?.code || null;
        }
      })
      .addCase(resumeTrapSession.pending, (state) => {
        state.session.loading = true;
        state.session.error = null;
        state.session.errorCode = null;
      })
      .addCase(resumeTrapSession.fulfilled, (state, action) => {
        state.session.loading = false;
        if (action.payload?.openSession) {
          applyOpenSession(state, action.payload);
        } else {
          state.session.session = null;
          const expired = normalizeSettlePayload(action.payload?.lastExpiredResult);
          if (expired?.result) {
            state.session.lastResult = expired;
            state.session.overlayOpen = true;
          }
          if (!state.session.overlayOpen) {
            state.session.scenario = null;
            state.session.rules = null;
          }
        }
      })
      .addCase(resumeTrapSession.rejected, (state, action) => {
        state.session.loading = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      })
      .addCase(startTrapSession.pending, (state) => {
        state.session.loading = true;
        state.session.error = null;
        state.session.errorCode = null;
        state.session.overlayOpen = false;
        state.session.lastResult = null;
      })
      .addCase(startTrapSession.fulfilled, (state, action) => {
        state.session.loading = false;
        applyOpenSession(state, action.payload);
      })
      .addCase(startTrapSession.rejected, (state, action) => {
        state.session.loading = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      })
      .addCase(submitTrapSession.pending, (state) => {
        state.session.submitting = true;
        state.session.error = null;
      })
      .addCase(submitTrapSession.fulfilled, (state, action) => {
        state.session.submitting = false;
        applySettle(state, action.payload);
      })
      .addCase(submitTrapSession.rejected, (state, action) => {
        state.session.submitting = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      })
      .addCase(expireTrapSession.pending, (state) => {
        state.session.submitting = true;
        state.session.error = null;
      })
      .addCase(expireTrapSession.fulfilled, (state, action) => {
        state.session.submitting = false;
        applySettle(state, action.payload);
      })
      .addCase(expireTrapSession.rejected, (state, action) => {
        state.session.submitting = false;
        const status = action.payload?.status;
        if (status !== 409) {
          state.session.error = errorMessage(action.payload);
          state.session.errorCode = action.payload?.code || null;
        }
      })
      .addCase(resumeSniperSession.pending, (state) => {
        state.session.loading = true;
        state.session.error = null;
        state.session.errorCode = null;
      })
      .addCase(resumeSniperSession.fulfilled, (state, action) => {
        const payload = action.payload || {};
        state.session.loading = false;
        state.session.run = payload.run || null;
        state.session.lastRound = payload.lastRound || null;
        if (payload.openSession) {
          applyOpenSession(state, payload);
          return;
        }
        state.session.session = null;
        const expired = normalizeSettlePayload(payload.lastExpiredResult);
        if (expired?.result) {
          state.session.lastResult = expired;
          state.session.overlayOpen = true;
        }
        // Without an open round the server returns the last round's scenario for its result popup.
        if (payload.scenario) state.session.scenario = payload.scenario;
        else if (!state.session.overlayOpen) state.session.scenario = null;
        if (payload.run?.difficulty) state.session.difficulty = payload.run.difficulty;
      })
      .addCase(resumeSniperSession.rejected, (state, action) => {
        state.session.loading = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      })
      .addCase(startSniperSession.pending, (state) => {
        state.session.loading = true;
        state.session.error = null;
        state.session.errorCode = null;
        state.session.fieldError = null;
        state.session.overlayOpen = false;
        state.session.lastResult = null;
      })
      .addCase(startSniperSession.fulfilled, (state, action) => {
        state.session.loading = false;
        applyOpenSession(state, action.payload);
        state.session.run = action.payload?.run || null;
      })
      .addCase(startSniperSession.rejected, (state, action) => {
        state.session.loading = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      })
      .addCase(submitSniperSession.pending, (state) => {
        state.session.submitting = true;
        state.session.error = null;
        state.session.fieldError = null;
      })
      .addCase(submitSniperSession.fulfilled, (state, action) => {
        state.session.submitting = false;
        applySettle(state, action.payload);
        if (action.payload?.run) state.session.run = action.payload.run;
      })
      .addCase(submitSniperSession.rejected, (state, action) => {
        state.session.submitting = false;
        state.session.error = action.payload?.errors?.[0]?.message || errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
        state.session.fieldError = action.payload?.errors?.[0]?.field || null;
      })
      .addCase(expireSniperSession.pending, (state) => {
        state.session.submitting = true;
        state.session.error = null;
      })
      .addCase(expireSniperSession.fulfilled, (state, action) => {
        state.session.submitting = false;
        applySettle(state, action.payload);
        if (action.payload?.run) state.session.run = action.payload.run;
      })
      .addCase(expireSniperSession.rejected, (state, action) => {
        state.session.submitting = false;
        if (action.payload?.status !== 409) {
          state.session.error = errorMessage(action.payload);
          state.session.errorCode = action.payload?.code || null;
        }
      })
      .addCase(abandonSniperRun.pending, (state) => {
        state.session.loading = true;
        state.session.error = null;
        state.session.errorCode = null;
      })
      .addCase(abandonSniperRun.fulfilled, (state, action) => {
        state.session.loading = false;
        state.session.run = action.payload?.run || null;
        state.session.lastRound = null;
        state.session.session = null;
        state.session.scenario = null;
        state.session.lastResult = null;
        state.session.overlayOpen = false;
      })
      .addCase(abandonSniperRun.rejected, (state, action) => {
        state.session.loading = false;
        state.session.error = errorMessage(action.payload);
        state.session.errorCode = action.payload?.code || null;
      });
  },
});

export const {
  clearGamesError,
  setDifficultyDraft,
  closeResultOverlay,
  openResultOverlay,
  clearActiveRound,
  showLastRoundResult,
} = gamesSlice.actions;

export default gamesSlice.reducer;