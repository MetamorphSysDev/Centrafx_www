import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import {
  parseApiData,
  toRejectedValue,
  errorMessage,
} from '@/utils/helpers/api';

function senderDisplayName(msg) {
  const sender = msg?.sender;
  if (sender) {
    if (sender.displayUsername) return sender.displayUsername;
    const fromParts = [sender.firstName, sender.lastName].filter(Boolean).join(' ').trim();
    if (fromParts) return fromParts;
  }
  return (
    msg?.display_username
    || msg?.authorName
    || [msg?.first_name, msg?.last_name].filter(Boolean).join(' ').trim()
    || 'Trader'
  );
}

function mapMessage(msg, currentUserId) {
  if (!msg) return null;
  const senderUserId = msg.senderUserId || msg.sender_user_uuid || msg.authorId || msg.author?.id;
  return {
    ...msg,
    id: msg.id || msg.uuid,
    body: msg.body,
    createdAt: msg.createdAt || msg.created_at,
    senderUserId,
    metadata: msg.metadata || {},
    authorName: senderDisplayName(msg),
    authorId: senderUserId,
    me: Boolean(
      msg.me
      || (currentUserId && senderUserId && String(senderUserId) === String(currentUserId))
    ),
  };
}

function mapRoom(room) {
  return {
    id: room.id || room.uuid,
    name: room.title || room.name || (room.roomType === 'ib_private' ? 'IB Community' : 'Group'),
    roomType: room.roomType || room.room_type,
    memberCount: room.memberCount ?? room.member_count,
    ...room,
  };
}

export const fetchCommunity = createAsyncThunk(
  'community/fetchList',
  async (_params = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.CHAT_ROOMS);
      const data = parseApiData(response);
      const rooms = Array.isArray(data)
        ? data
        : data?.rooms || data?.items || [];
      const items = rooms.map(mapRoom);
      return { items, total: items.length };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const createGroupRoom = createAsyncThunk(
  'community/createGroup',
  async ({ title, memberUserUuids = [] }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(API_ROUTES.CHAT_ROOMS, {
        title,
        memberUserUuids,
      });
      const room = parseApiData(response);
      return mapRoom(room);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchRoomMembers = createAsyncThunk(
  'community/fetchMembers',
  async ({ roomId }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.CHAT_ROOM_MEMBERS(roomId));
      const data = parseApiData(response);
      const members = Array.isArray(data) ? data : data?.members || [];
      return { roomId, members };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const addRoomMembers = createAsyncThunk(
  'community/addMembers',
  async ({ roomId, userUuids }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.post(API_ROUTES.CHAT_ROOM_MEMBERS(roomId), { userUuids });
      const data = parseApiData(response);
      const currentUserId = getState().auth.data?.actor?.uuid || getState().auth.data?.actor?.id;
      const members = Array.isArray(data) ? data : data?.members || [];
      const message = data?.message ? mapMessage(data.message, currentUserId) : null;
      return { roomId, members, message };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const searchNetworkUsers = createAsyncThunk(
  'community/searchNetworkUsers',
  async ({ q = '', limit = 20 } = {}, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.CHAT_NETWORK_USERS, {
        params: { q, limit },
      });
      const data = parseApiData(response);
      const users = Array.isArray(data) ? data : data?.users || [];
      return users;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchChatMessages = createAsyncThunk(
  'community/fetchMessages',
  // `before` is the cursor from the previous page: older messages are prepended, not replaced.
  async ({ roomId, before = null }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const currentUserId = getState().auth.data?.actor?.uuid || getState().auth.data?.actor?.id;
      const api = cfxApi(token);
      const params = { limit: 50, ...(before || {}) };
      const response = await api.get(`${API_ROUTES.CHAT_ROOMS}/${roomId}/messages`, { params });
      const data = parseApiData(response);
      const items = Array.isArray(data)
        ? data
        : data?.items || data?.messages || data?.rows || [];
      return {
        roomId,
        older: Boolean(before),
        hasMore: Boolean(data?.hasMore),
        nextCursor: data?.nextCursor || null,
        items: items
          .map((msg) => mapMessage(msg, currentUserId))
          .filter(Boolean)
          .reverse(),
      };
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const sendChatMessage = createAsyncThunk(
  'community/sendMessage',
  async ({ roomId, body, mentions = [] }, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const currentUserId = getState().auth.data?.actor?.uuid || getState().auth.data?.actor?.id;
      const api = cfxApi(token);
      const response = await api.post(`${API_ROUTES.CHAT_ROOMS}/${roomId}/messages`, {
        body,
        mentions,
      });
      const msg = parseApiData(response);
      return mapMessage(
        {
          ...msg,
          authorName: 'You',
          me: true,
        },
        currentUserId
      );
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
  messagesHasMore: false,
  messagesCursor: null,
  loadingOlder: false,
  activeRoomId: null,
  streamConnected: false,
  members: [],
  membersLoading: false,
  networkUsers: [],
  data: null,
};

const communitySlice = createSlice({
  name: 'community',
  initialState,
  reducers: {
    setActiveRoom(state, action) {
      state.activeRoomId = action.payload;
      state.members = [];
      state.messages = [];
      state.streamConnected = false;
    },
    appendChatMessage(state, action) {
      const incoming = action.payload;
      if (!incoming) return;
      const id = incoming.id || incoming.uuid;
      if (id && state.messages.some((m) => m.id === id)) return;
      state.messages.push(incoming);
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
    clearNetworkUsers(state) {
      state.networkUsers = [];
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
      .addCase(createGroupRoom.fulfilled, (state, action) => {
        if (!action.payload) return;
        state.items = [...state.items, action.payload];
        state.total = state.items.length;
        state.activeRoomId = action.payload.id;
        state.messages = [];
      })
      .addCase(fetchRoomMembers.pending, (state) => {
        state.membersLoading = true;
      })
      .addCase(fetchRoomMembers.fulfilled, (state, action) => {
        state.membersLoading = false;
        state.members = action.payload.members;
        const room = state.items.find((r) => r.id === action.payload.roomId);
        if (room) room.memberCount = action.payload.members.length;
      })
      .addCase(fetchRoomMembers.rejected, (state) => {
        state.membersLoading = false;
      })
      .addCase(addRoomMembers.fulfilled, (state, action) => {
        state.members = action.payload.members;
        const room = state.items.find((r) => r.id === action.payload.roomId);
        if (room) room.memberCount = action.payload.members.length;
        const message = action.payload.message;
        if (message?.id && !state.messages.some((item) => item.id === message.id)) {
          state.messages.push(message);
        }
      })
      .addCase(searchNetworkUsers.fulfilled, (state, action) => {
        state.networkUsers = action.payload;
      })
      .addCase(fetchChatMessages.pending, (state, action) => {
        if (action.meta.arg?.before) state.loadingOlder = true;
      })
      .addCase(fetchChatMessages.rejected, (state) => {
        state.loadingOlder = false;
      })
      .addCase(fetchChatMessages.fulfilled, (state, action) => {
        const { items, older, hasMore, nextCursor, roomId } = action.payload;
        if (roomId && state.activeRoomId && roomId !== state.activeRoomId) return;
        if (older) {
          const known = new Set(state.messages.map((m) => m.id));
          state.messages = [...items.filter((m) => !known.has(m.id)), ...state.messages];
        } else {
          state.messages = items;
        }
        state.messagesHasMore = hasMore;
        state.messagesCursor = nextCursor;
        state.loadingOlder = false;
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        if (!action.payload) return;
        const id = action.payload.id;
        if (id && state.messages.some((m) => m.id === id)) return;
        state.messages.push(action.payload);
      });
  },
});

export const {
  setActiveRoom,
  appendChatMessage,
  setStreamConnected,
  resetChatMessages,
  clearCommunityError,
  clearNetworkUsers,
} = communitySlice.actions;
export default communitySlice.reducer;

export { mapMessage };
