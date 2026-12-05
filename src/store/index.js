import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { registerTokenRefreshHandler } from '@/utils/api/tokenRefresh';
import authReducer, { accessTokenRefreshed, authLogout, resetAuth } from './features/auth/authSlice';
import notificationsReducer from './features/notificationsSlice';
import mainReducer from './features/main/mainSlice';
import newsReducer from './features/news/newsSlice';
import calendarReducer from './features/calendar/calendarSlice';
import analysisReducer from './features/analysis/analysisSlice';
import signalsReducer from './features/signals/signalsSlice';
import communityReducer from './features/community/communitySlice';
import gamesReducer from './features/games/gamesSlice';
import systemNotificationsReducer from './features/systemNotifications/systemNotificationsSlice';
import adminIbsReducer from './features/adminIbs/adminIbsSlice';
import clientsReducer from './features/clients/clientsSlice';
import invitationsReducer from './features/invitations/invitationsSlice';
import announcementsReducer from './features/announcements/announcementsSlice';
import brokersReducer from './features/brokers/brokersSlice';
import supportReducer from './features/support/supportSlice';
import subscriptionsReducer from './features/subscriptions/subscriptionsSlice';
import settingsReducer from './features/settings/settingsSlice';
import usersReducer from './features/users/usersSlice';
import rolesReducer from './features/roles/rolesSlice';

const appReducer = combineReducers({
  auth: authReducer,
  notifications: notificationsReducer,
  main: mainReducer,
  news: newsReducer,
  calendar: calendarReducer,
  analysis: analysisReducer,
  signals: signalsReducer,
  community: communityReducer,
  games: gamesReducer,
  systemNotifications: systemNotificationsReducer,
  adminIbs: adminIbsReducer,
  clients: clientsReducer,
  invitations: invitationsReducer,
  announcements: announcementsReducer,
  brokers: brokersReducer,
  support: supportReducer,
  subscriptions: subscriptionsReducer,
  settings: settingsReducer,
  users: usersReducer,
  roles: rolesReducer,
});

const SESSION_END_ACTIONS = new Set([
  authLogout.fulfilled.type,
  authLogout.rejected.type,
  resetAuth.type,
]);

function rootReducer(state, action) {
  return appReducer(SESSION_END_ACTIONS.has(action.type) ? undefined : state, action);
}

const store = configureStore({
  reducer: rootReducer,
});

registerTokenRefreshHandler((accessToken) => store.dispatch(accessTokenRefreshed(accessToken)));

export default store;