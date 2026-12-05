import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import {
  parseApiData,
  toRejectedValue,
  errorMessage,
} from '@/utils/helpers/api';

export const fetchCommunity = createAsyncThunk(
  'community/fetchList',
  async (_params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.CHAT_ROOMS_ME);
      const room = parseApiData(response);
      if (!room) return { items: [], total: 0 };
      return {
        items: [
          {
            id: room.id || room.uuid,
            name: room.title || 'IB Community',
            ...room,
          },
        ],
        total: 1,
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchChatMessages = createAsyncThunk(
  'community/fetchMessages',
  async ({ roomId }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(`${API_ROUTES.CHAT_ROOMS}/${roomId}/messages`);
      const data = parseApiData(response);
      const items = Array.isArray(data)
        ? data
        : data?.items || data?.messages || data?.rows || [];
      return {
        items: items.map((msg) => ({
          id: msg.id || msg.uuid,
          body: msg.body,
          createdAt: msg.createdAt || msg.created_at,
          authorName:
            msg.authorName
            || [msg.first_name, msg.last_name].filter(Boolean).join(' ')
            || msg.display_username
            || 'Trader',
          author: msg.author,
          ...msg,
        })),
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const sendChatMessage = createAsyncThunk(
  'community/sendMessage',
  async ({ roomId, body }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(`${API_ROUTES.CHAT_ROOMS}/${roomId}/messages`, { body });
      const msg = parseApiData(response);
      return {
        id: msg?.id || msg?.uuid,
        body: msg?.body || body,
        createdAt: msg?.createdAt || msg?.created_at,
        authorName: 'You',
        ...msg,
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
  messages: [],
  activeRoomId: null,
  streamConnected: false,
  data: null,
};

const communitySlice = createSlice({
  name: 'community',
  initialState,
  reducers: {
    setActiveRoom(state, action) {
      state.activeRoomId = action.payload;
    },
    appendChatMessage(state, action) {
      state.messages.push(action.payload);
    },
    setStreamConnected(state, action) {
      state.streamConnected = action.payload;
    },
    resetChatMessages(state) {
      state.messages = [];
    },
    clearCommunityError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCommunity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCommunity.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        if (action.payload.items[0] && !state.activeRoomId) {
          state.activeRoomId = action.payload.items[0].id;
        }
      })
      .addCase(fetchCommunity.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(fetchChatMessages.fulfilled, (state, action) => {
        state.messages = action.payload.items;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        if (action.payload) state.messages.push(action.payload);
      });
  },
});

export const {
  setActiveRoom,
  appendChatMessage,
  setStreamConnected,
  resetChatMessages,
  clearCommunityError,
} = communitySlice.actions;
export default communitySlice.reducer;
