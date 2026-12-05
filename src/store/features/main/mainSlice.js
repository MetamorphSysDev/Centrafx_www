import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { cfxApi } from '@/utils/api/clients';
import { API_ROUTES } from '@/app/constants/app-constants';
import { parseApiData, toRejectedValue, errorMessage } from '@/utils/helpers/api';

export const fetchMain = createAsyncThunk(
  'main/fetch',
  async (_, { getState, rejectWithValue }) => {
    try {
      const token = getState().auth.data?.accessToken;
      const api = cfxApi(token);
      const response = await api.get(API_ROUTES.MAIN_DASHBOARD);
      return parseApiData(response);
    } catch (error) {
      return rejectWithValue(toRejectedValue(error));
    }
  }
);

const initialState = {
  loading: false,
  error: null,
  data: null,
};

const mainSlice = createSlice({
  name: 'main',
  initialState,
  reducers: {
    clearMainError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMain.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMain.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchMain.rejected, (state, action) => {
        state.loading = false;
        state.error = errorMessage(action.payload);
      });
  },
});

export const { clearMainError } = mainSlice.actions;
export default mainSlice.reducer;