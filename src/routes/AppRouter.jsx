import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ROUTES } from '@/app/constants/app-constants';
import { DATA_PERMISSIONS } from '@/app/constants/permission-constants';
import ProtectedRoute from '@/components/guards/ProtectedRoute';
import RequirePermission from '@/components/guards/RequirePermission';
import AppLayout from '@/components/layout/AppLayout';

import LoginPage from '@/pages/auth/LoginPage';
import InviteSignupPage from '@/pages/auth/InviteSignupPage';
import VerifyEmailPage from '@/pages/auth/VerifyEmailPage';
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';

import MainPage from '@/pages/main/MainPage';
import RoleHomePage from '@/pages/home/RoleHomePage';
import NewsPage from '@/pages/news/NewsPage';
import CalendarPage from '@/pages/calendar/CalendarPage';
import AnalysisPage from '@/pages/analysis/AnalysisPage';
import MarketPage from '@/pages/markets/MarketPage';
import SignalsPage from '@/pages/signals/SignalsPage';
import CommunityPage from '@/pages/community/CommunityPage';
import GamesHubPage from '@/pages/games/GamesHubPage';
import CandleRoundPage from '@/pages/games/CandleRoundPage';
import CandleRulesPage from '@/pages/games/CandleRulesPage';
import TrapRoundPage from '@/pages/games/TrapRoundPage';
import TrapRulesPage from '@/pages/games/TrapRulesPage';
import SniperRoundPage from '@/pages/games/SniperRoundPage';
import SniperRulesPage from '@/pages/games/SniperRulesPage';
import GamesLeaderboardPage from '@/pages/games/GamesLeaderboardPage';
import GamesHistoryPage from '@/pages/games/GamesHistoryPage';
import SettingsPage from '@/pages/settings/SettingsPage';
import NotificationsPage from '@/pages/notifications/NotificationsPage';
import SupportPage from '@/pages/support/SupportPage';

import IbsPage from '@/pages/admin/IbsPage';
import ClientsPage from '@/pages/admin/ClientsPage';
import InvitationsPage from '@/pages/admin/InvitationsPage';
import AnnouncementsPage from '@/pages/admin/AnnouncementsPage';
import SubscriptionsPage from '@/pages/admin/SubscriptionsPage';
import SupportInboxPage from '@/pages/admin/SupportInboxPage';
import SystemNotificationsPage from '@/pages/admin/SystemNotificationsPage';
import UsersPage from '@/pages/admin/UsersPage';
import UserFormPage from '@/pages/admin/UserFormPage';
import RolesPage from '@/pages/admin/RolesPage';
import RoleFormPage from '@/pages/admin/RoleFormPage';

import MyClientsPage from '@/pages/ib/MyClientsPage';
import BrokersPage from '@/pages/ib/BrokersPage';
import IbInvitationsPage from '@/pages/ib/IbInvitationsPage';
import IbAnnouncementsPage from '@/pages/ib/IbAnnouncementsPage';
import SignalsDeskPage from '@/pages/ib/SignalsDeskPage';
import IbCommunityPage from '@/pages/ib/IbCommunityPage';
import IbSupportPage from '@/pages/ib/IbSupportPage';

import ForbiddenPage from '@/pages/errors/ForbiddenPage';
import NotFoundPage from '@/pages/errors/NotFoundPage';
import { defaultHomeRoute } from '@/utils/helpers/permissions';
import { useAuth } from '@/hooks/useAuth';

function HomeRedirect() {
  const { actorType, isAdmin } = useAuth();
  return <Navigate to={defaultHomeRoute(actorType, isAdmin)} replace />;
}

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.INVITE_SIGNUP} element={<InviteSignupPage />} />
        <Route path={ROUTES.REGISTER} element={<InviteSignupPage />} />
        <Route path={ROUTES.VERIFY_EMAIL} element={<VerifyEmailPage />} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
        <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />

        <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
        <Route path={ROUTES.NOT_FOUND} element={<NotFoundPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path={ROUTES.HOME} element={<HomeRedirect />} />
            <Route path={ROUTES.MAIN} element={<MainPage />} />
            <Route path={ROUTES.ADMIN_HOME} element={<RoleHomePage />} />
            <Route path={ROUTES.IB_HOME} element={<RoleHomePage />} />
            <Route path={ROUTES.NEWS} element={<NewsPage />} />
            <Route path={ROUTES.CALENDAR} element={<CalendarPage />} />
            <Route path={ROUTES.ANALYSIS} element={<AnalysisPage />} />
            <Route path={`${ROUTES.MARKETS}/:code?`} element={<MarketPage />} />
            <Route path={ROUTES.SIGNALS} element={<SignalsPage />} />
            <Route path={ROUTES.COMMUNITY} element={<CommunityPage />} />
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.GAME_LIST} />}>
              <Route path={ROUTES.GAMES} element={<GamesHubPage />} />
              <Route path={ROUTES.GAMES_CANDLE} element={<CandleRoundPage />} />
              <Route path={ROUTES.GAMES_CANDLE_RULES} element={<CandleRulesPage />} />
              <Route path={ROUTES.GAMES_TRAP} element={<TrapRoundPage />} />
              <Route path={ROUTES.GAMES_TRAP_RULES} element={<TrapRulesPage />} />
              <Route path={ROUTES.GAMES_SNIPER} element={<SniperRoundPage />} />
              <Route path={ROUTES.GAMES_SNIPER_RULES} element={<SniperRulesPage />} />
              <Route path={ROUTES.GAMES_LEADERBOARD} element={<GamesLeaderboardPage />} />
              <Route path={ROUTES.GAMES_HISTORY} element={<GamesHistoryPage />} />
            </Route>
            <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
            <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsPage />} />
            {/* One route with an optional ticket, so opening a ticket keeps the list mounted. */}
            <Route path={`${ROUTES.SUPPORT}/:uuid?`} element={<SupportPage />} />

            <Route element={<RequirePermission permission={DATA_PERMISSIONS.USER_CREATE} />}>
              <Route path={ROUTES.ADMIN_USERS_NEW} element={<UserFormPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.USER_LIST} />}>
              <Route path={ROUTES.ADMIN_USERS} element={<UsersPage />} />
              <Route path={ROUTES.ADMIN_USER_DETAIL} element={<UserFormPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.ROLE_CREATE} />}>
              <Route path={ROUTES.ADMIN_ROLES_NEW} element={<RoleFormPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.ROLE_LIST} />}>
              <Route path={ROUTES.ADMIN_ROLES} element={<RolesPage />} />
              <Route path={ROUTES.ADMIN_ROLE_DETAIL} element={<RoleFormPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.IB_LIST} />}>
              <Route path={ROUTES.ADMIN_IBS} element={<IbsPage />} />
            </Route>
            <Route element={<RequirePermission any={[DATA_PERMISSIONS.CLIENT_LIST, DATA_PERMISSIONS.CLIENT_REASSIGN_IB]} />}>
              <Route path={ROUTES.ADMIN_CLIENTS} element={<ClientsPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.INVITATION_LIST} />}>
              <Route path={ROUTES.ADMIN_INVITATIONS} element={<InvitationsPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.ANNOUNCEMENT_CREATE} />}>
              <Route path={ROUTES.ADMIN_ANNOUNCEMENTS} element={<AnnouncementsPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.NOTIFICATION_CREATE} />}>
              <Route path={ROUTES.ADMIN_SYSTEM_NOTIFICATIONS} element={<SystemNotificationsPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.SUBSCRIPTION_LIST} />}>
              <Route path={ROUTES.ADMIN_SUBSCRIPTIONS} element={<SubscriptionsPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.SUPPORT_INBOX} />}>
              <Route path={`${ROUTES.ADMIN_SUPPORT}/:uuid?`} element={<SupportInboxPage />} />
            </Route>

            <Route element={<RequirePermission permission={DATA_PERMISSIONS.CLIENT_LIST} />}>
              <Route path={ROUTES.IB_MY_CLIENTS} element={<MyClientsPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.BROKER_LIST} />}>
              <Route path={ROUTES.IB_BROKERS} element={<BrokersPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.INVITATION_CREATE} />}>
              <Route path={ROUTES.IB_INVITATIONS} element={<IbInvitationsPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.ANNOUNCEMENT_CREATE} />}>
              <Route path={ROUTES.IB_ANNOUNCEMENTS} element={<IbAnnouncementsPage />} />
            </Route>
            <Route element={<RequirePermission permission={DATA_PERMISSIONS.DASHBOARD_MAIN} />}>
              <Route path={ROUTES.IB_COMMUNITY} element={<IbCommunityPage />} />
              <Route path={`${ROUTES.IB_SUPPORT}/:uuid?`} element={<IbSupportPage />} />
            </Route>

            <Route element={<RequirePermission permission={DATA_PERMISSIONS.SIGNAL_CREATE} />}>
              <Route path={ROUTES.IB_SIGNALS_DESK} element={<SignalsDeskPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRouter;