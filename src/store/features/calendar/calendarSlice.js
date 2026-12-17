import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import {
  parseApiData,
  parsePaginatedResponse,
  toRejectedValue,
  errorMessage,
} from '@/utils/helpers/api';


export const fetchCalendar = createAsyncThunk(
  'calendar/fetchList',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.CALENDAR, { params });
      return parsePaginatedResponse(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

const REMINDER_LEAD_MS = 30 * 60 * 1000;

function normalizeEvent(row) {
  return {
    id: row.uuid ?? row.id,
    title: row.title,
    countryCode: row.country_code ?? row.countryCode ?? null,
    currency: row.currency ?? null,
    impact: String(row.impact || 'low').toLowerCase(),
    startsAt: row.event_at ?? row.startsAt ?? null,
    actual: row.actual_value ?? row.actual ?? null,
    forecast: row.forecast_value ?? row.forecast ?? null,
    previous: row.previous_value ?? row.previous ?? null,
  };
}

export const fetchReminders = createAsyncThunk(
  'calendar/fetchReminders',
  async (_arg, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.CALENDAR_REMINDERS);
      const rows = parseApiData(response);
      const list = Array.isArray(rows) ? rows : rows?.items || [];
      return list;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const setEventReminder = createAsyncThunk(
  'calendar/setReminder',
  async ({ eventId, startsAt }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const remindAt = new Date(new Date(startsAt).getTime() - REMINDER_LEAD_MS).toISOString();
      const response = await api.post(API_ROUTES.CALENDAR_REMINDERS, {
        economic_event_uuid: eventId,
        remind_at: remindAt,
      });
      return { eventId, reminder: parseApiData(response) };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const clearEventReminder = createAsyncThunk(
  'calendar/clearReminder',
  async ({ eventId }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      await api.delete(`${API_ROUTES.CALENDAR_REMINDERS}/${encodeURIComponent(eventId)}`);
      return { eventId };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

const initialState = {
  reminders: {},
  loading: false,
  error: null,
  items: [],
  total: 0,
  page: 1,
  pageSize: 15,
  data: null,
};

const calendarSlice = createSlice({
  name: 'calendar',
  initialState,
  reducers: {
    clearCalendarError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCalendar.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCalendar.fulfilled, (state, action) => {
        state.loading = false;
        state.items = (action.payload.items || []).map(normalizeEvent);
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
      })
      .addCase(fetchCalendar.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(fetchReminders.fulfilled, (state, action) => {
        const next = { ...state.reminders };
        (action.payload || []).forEach((row) => {
          const id = row.economic_event_uuid || row.eventId || row.event_uuid;
          if (id) next[id] = 'set';
        });
        state.reminders = next;
      })
      .addCase(setEventReminder.pending, (state, action) => {
        state.reminders[action.meta.arg.eventId] = 'saving';
      })
      .addCase(setEventReminder.fulfilled, (state, action) => {
        state.reminders[action.payload.eventId] = 'set';
      })
      .addCase(setEventReminder.rejected, (state, action) => {
        state.reminders[action.meta.arg.eventId] = 'error';
      })
      .addCase(clearEventReminder.pending, (state, action) => {
        state.reminders[action.meta.arg.eventId] = 'saving';
      })
      .addCase(clearEventReminder.fulfilled, (state, action) => {
        delete state.reminders[action.payload.eventId];
      })
      .addCase(clearEventReminder.rejected, (state, action) => {
        state.reminders[action.meta.arg.eventId] = 'set';
      });
  },
});

export const { clearCalendarError } = calendarSlice.actions;
export default calendarSlice.reducer;
