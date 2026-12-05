import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  message: '',
  type: 'success',
  isVisible: false,
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    triggerSuccessNotification(state, action) {
      state.message = action.payload;
      state.type = 'success';
      state.isVisible = true;
    },
    triggerErrorNotification(state, action) {
      state.message = action.payload;
      state.type = 'error';
      state.isVisible = true;
    },
    triggerWarningNotification(state, action) {
      state.message = action.payload;
      state.type = 'warning';
      state.isVisible = true;
    },
    triggerInfoNotification(state, action) {
      state.message = action.payload;
      state.type = 'info';
      state.isVisible = true;
    },
    clearNotification(state) {
      state.isVisible = false;
      state.message = '';
    },
  },
});

export const {
  triggerSuccessNotification,
  triggerErrorNotification,
  triggerWarningNotification,
  triggerInfoNotification,
  clearNotification,
} = notificationsSlice.actions;

export default notificationsSlice.reducer;