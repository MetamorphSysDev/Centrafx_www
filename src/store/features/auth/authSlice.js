import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { toRejectedValue, errorMessage, parseApiData } from '@/utils/helpers/api';
import { cfxApi } from '@/utils/api/clients';
import {
  API_ROUTES,
  AUTH_ME_TIMEOUT_MS,
  AUTH_STORAGE_KEYS,
  MESSAGES
} from '@/app/constants/app-constants';
import { permissionsForActorType } from '@/utils/helpers/permissions';
import { clearAllDeskPublished } from '@/utils/helpers/deskSession';
import {
  triggerSuccessNotification,
  triggerErrorNotification,
} from '@/store/features/notificationsSlice';

const STORAGE_KEY = AUTH_STORAGE_KEYS.PERSISTENT;
const SESSION_KEY = AUTH_STORAGE_KEYS.SESSION;

function loadFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (stored) {
      return sanitizeStoredAuth(JSON.parse(stored));
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }
  return null;
}

function saveToStorage(data, rememberMe = null) {
  try {
    const payload = JSON.stringify(sanitizeStoredAuth(data) || emptyAuthData());
    const persist =
      rememberMe === null
        ? Boolean(localStorage.getItem(STORAGE_KEY)) || !sessionStorage.getItem(SESSION_KEY)
        : rememberMe;

    if (persist) {
      localStorage.setItem(STORAGE_KEY, payload);
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, payload);
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage full or unavailable
  }
}

function clearStorage() {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  clearAllDeskPublished();
}

function emptyAuthData() {
  return {
    accessToken: null,
    actor: null,
    actorType: null,
    permissions: [],
    isAdmin: false,
  };
}

function sanitizeStoredAuth(data) {
  if (!data || typeof data !== 'object') return null;
  const { refreshToken: _ignored, ...rest } = data;
  return rest;
}

function normalizeAuthPayload(raw, rememberMe) {
  const actorType =
    raw?.actorType
    || raw?.actor?.primary_role
    || raw?.actor?.primaryRole
    || raw?.actor?.type
    || 'client';
  const isAdmin = Boolean(raw?.isAdmin || actorType === 'admin');
  // Honor an explicit empty permissions array from the API (deny-by-default).
  // Only fall back to ROLE_PERMISSION_MAP when the field is missing entirely.
  const permissions = Array.isArray(raw?.permissions)
    ? raw.permissions
    : permissionsForActorType(actorType);

  return {
    accessToken: raw?.accessToken || null,
    actor: raw?.actor || null,
    actorType,
    permissions,
    isAdmin,
    rememberMe,
  };
}

const initialData = loadFromStorage();

const initialState = {
  data: initialData ? { ...emptyAuthData(), ...initialData } : emptyAuthData(),
  verified: false,
  loading: false,
  error: null,
};

export const authLogin = createAsyncThunk(
  'auth/login',
  async ({ email, password, rememberMe = true }, { rejectWithValue }) => {
    try {
      const api = cfxApi();
      const response = await api.post(API_ROUTES.AUTH_LOGIN, { email, password });
      const data = parseApiData(response);
      return normalizeAuthPayload(data, rememberMe);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const requestPasswordReset = createAsyncThunk(
  'auth/requestPasswordReset',
  async ({ email }, { rejectWithValue }) => {
    try {
      const api = cfxApi();
      await api.post(API_ROUTES.AUTH_FORGOT_PASSWORD, { email });
      return true;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const submitPasswordReset = createAsyncThunk(
  'auth/submitPasswordReset',
  async ({ token, password }, { rejectWithValue }) => {
    try {
      const api = cfxApi();
      await api.post(API_ROUTES.AUTH_RESET_PASSWORD, { token, password });
      return true;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const inviteSignup = createAsyncThunk(
  'auth/inviteSignup',
  async ({ token, email, password, firstName, lastName, nickname }, { rejectWithValue }) => {
    try {
      const api = cfxApi();
      const response = await api.post(API_ROUTES.AUTH_INVITE_SIGNUP, {
        token,
        email,
        password,
        firstName,
        lastName,
        ...(nickname ? { nickname } : {})
      });
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const verifyEmail = createAsyncThunk(
  'auth/verifyEmail',
  async ({ token }, { rejectWithValue }) => {
    try {
      const api = cfxApi();
      await api.post(API_ROUTES.AUTH_VERIFY_EMAIL, { token });
      return true;
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const fetchMe = createAsyncThunk(
  'auth/fetchMe',
  async (_, { getState, rejectWithValue }) => {
    const token = getState().auth.data?.accessToken;
    if (!token) {
      return rejectWithValue({ message: MESSAGES.SESSION_EXPIRED, status: 401 });
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), AUTH_ME_TIMEOUT_MS);
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.AUTH_ME, { signal: controller.signal });
      clearTimeout(timer);
      const data = parseApiData(response);
      return normalizeAuthPayload(data, null);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

export const authLogout = createAsyncThunk('auth/logout', async (_, { getState }) => {
  const token = getState().auth.data?.accessToken;
  try {
    if (token) {
      const api = cfxApi(token);
      await api.post(API_ROUTES.AUTH_LOGOUT);
    }
  } catch {
    // Session may already be invalid
  }
  return true;
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    accessTokenRefreshed(state, action) {
      if (state.data) {
        state.data.accessToken = action.payload;
        saveToStorage(state.data);
      }
    },
    resetAuth() {
      clearStorage();
      return { ...initialState, data: emptyAuthData(), verified: false };
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(authLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(authLogin.fulfilled, (state, action) => {
        state.loading = false;
        state.data = { ...emptyAuthData(), ...action.payload };
        state.verified = true;
        saveToStorage(state.data, action.payload.rememberMe);
      })
      .addCase(authLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      })
      .addCase(fetchMe.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.loading = false;
        state.data = { ...state.data, ...action.payload, accessToken: state.data.accessToken };
        state.verified = true;
        saveToStorage(state.data);
      })
      .addCase(fetchMe.rejected, (state) => {
        state.loading = false;
        state.verified = true;
      })
      .addCase(authLogout.fulfilled, (state) => {
        Object.assign(state, { ...initialState, data: emptyAuthData(), verified: false });
        clearStorage();
      })
      .addCase(requestPasswordReset.fulfilled, () => {})
      .addCase(submitPasswordReset.fulfilled, () => {})
      .addCase(verifyEmail.fulfilled, () => {});
  },
});

export const { accessTokenRefreshed, resetAuth, clearAuthError } = authSlice.actions;
export default authSlice.reducer;

export const authSideEffects = {
  loginSuccess: triggerSuccessNotification,
  loginError: triggerErrorNotification,
};