import React, { Component, ErrorInfo, ReactNode } from 'react';
import {
  Outlet,
  Route,
  createBrowserRouter,
  createHashRouter,
  createRoutesFromElements,
  redirect,
  useMatch,
} from 'react-router-dom';
import { ScreenSize, useScreenSizeContext } from '../hooks/useScreenSize';

// ASPHALON: User-friendly error boundary
interface AppErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  showDetails: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, AppErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null, showDetails: false };
  }

  static getDerivedStateFromError(error: Error): Partial<AppErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App Error:', error, errorInfo);
  }

  handleGoBack = () => {
    // Try to recover by navigating home
    this.setState({ hasError: false, error: null });
    window.location.hash = '#/home';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          padding: '20px',
          backgroundColor: '#111B21',
          color: '#E9EDEF',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}>
          {/* Friendly icon */}
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>😕</div>

          <h2 style={{ marginBottom: '8px', fontSize: '20px', fontWeight: 500 }}>
            Oops! Something didn't work
          </h2>

          <p style={{ marginBottom: '24px', color: '#8696A0', textAlign: 'center', maxWidth: '400px' }}>
            Don't worry, your messages are safe. Let's try going back.
          </p>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={this.handleGoBack}
              style={{
                padding: '12px 24px',
                backgroundColor: '#808CC2',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 500,
              }}
            >
              Go Back
            </button>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '12px 24px',
                backgroundColor: '#202C33',
                color: '#E9EDEF',
                border: '1px solid #3B4A54',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              Reload App
            </button>
          </div>

          {/* Collapsible error details */}
          <button
            onClick={() => this.setState(s => ({ showDetails: !s.showDetails }))}
            style={{
              marginTop: '24px',
              background: 'none',
              border: 'none',
              color: '#8696A0',
              cursor: 'pointer',
              fontSize: '12px',
              textDecoration: 'underline',
            }}
          >
            {this.state.showDetails ? 'Hide details' : 'Show technical details'}
          </button>

          {this.state.showDetails && (
            <pre style={{
              marginTop: '12px',
              fontSize: '11px',
              backgroundColor: '#202C33',
              padding: '12px',
              borderRadius: '8px',
              maxWidth: '500px',
              maxHeight: '200px',
              overflow: 'auto',
              whiteSpace: 'pre-wrap',
              color: '#8696A0',
            }}>
              {this.state.error?.message}
              {'\n\n'}
              {this.state.error?.stack?.slice(0, 800)}
            </pre>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

import { ClientConfig } from '../hooks/useClientConfig';
import { AuthLayout, Login, Register, ResetPassword } from './auth';
import {
  DIRECT_PATH,
  HOME_PATH,
  LOGIN_PATH,
  INBOX_PATH,
  REGISTER_PATH,
  RESET_PASSWORD_PATH,
  _CREATE_PATH,
  _INVITES_PATH,
  _NOTIFICATIONS_PATH,
  _ROOM_PATH,
  _SEARCH_PATH,
  CREATE_PATH,
} from './paths';
import {
  getAppPathFromHref,
  getHomePath,
  getInboxNotificationsPath,
  getLoginPath,
  getOriginBaseUrl,
} from './pathUtils';
import { ClientBindAtoms, ClientLayout, ClientRoot } from './client';
import { HomeSearch } from './client/home';
import { DirectCreate } from './client/direct';
import { Chats } from './client/chats';
import { Notifications, Inbox, Invites } from './client/inbox';
import { setAfterLoginRedirectPath } from './afterLoginRedirectPath';
import { WelcomePage } from './client/WelcomePage';
import { MobileFriendlyPageNav } from './MobileFriendly';
import { ClientInitStorageAtom } from './client/ClientInitStorageAtom';
import { ClientNonUIFeatures } from './client/ClientNonUIFeatures';
import { AuthRouteThemeManager, UnAuthRouteThemeManager } from './ThemeManager';
import { ReceiveSelfDeviceVerification } from '../components/DeviceVerification';
import { AutoRestoreBackupOnVerification } from '../components/BackupRestore';
import { RoomSettingsRenderer } from '../features/room-settings';
import { ClientRoomsNotificationPreferences } from './client/ClientRoomsNotificationPreferences';
import { SpaceSettingsRenderer } from '../features/space-settings';
import { UserRoomProfileRenderer } from '../components/UserRoomProfileRenderer';
import { CreateRoomModalRenderer } from '../features/create-room';
import { HomeCreateRoom } from './client/home/CreateRoom';
import { Create } from './client/create';
import { CreateSpaceModalRenderer } from '../features/create-space';
import { SearchModalRenderer } from '../features/search';
import { getFallbackSession } from '../state/sessions';
import { useSelectedRoom } from '../hooks/router/useSelectedRoom';
import ChatContainer from '../whatsapp-ui/components/chat-new/ChatContainer';
import OnboardingTutorial from '../whatsapp-ui/components/onboarding/OnboardingTutorial';
import { PageRoot } from '../components/page';

// ASPHALON: WhatsApp-style page layout — sidebar + content area
function WhatsAppPageLayout() {
  const screenSize = useScreenSizeContext();
  // ASPHALON: Treat both Mobile AND Tablet as single-column layout (most phones/tablets)
  const isMobile = screenSize === ScreenSize.Mobile || screenSize === ScreenSize.Tablet;
  const homeExact = useMatch({ path: HOME_PATH, caseSensitive: true, end: true });

  // On mobile: show sidebar OR content, never both
  // On desktop: show sidebar (30%) + content (70%)
  if (isMobile) {
    return (
      <AppErrorBoundary>
        <div className="fixed inset-0 overflow-hidden bg-[#111B21]">
          {homeExact ? (
            // Mobile: viewing chat list
            <Chats />
          ) : (
            // Mobile: viewing a specific chat
            <Outlet />
          )}
        </div>
        <OnboardingTutorial />
      </AppErrorBoundary>
    );
  }

  // Desktop: side-by-side layout
  return (
    <AppErrorBoundary>
      <div className="flex overflow-hidden bg-[#111B21] fixed inset-0">
        {/* Sidebar - 30% width on desktop */}
        <div className="w-[30%] min-w-[300px] max-w-[400px] h-full flex-shrink-0 border-r border-[#2a3942]">
          <Chats />
        </div>
        {/* Content area - remaining width */}
        <div className="flex-1 min-w-0 h-full overflow-hidden">
          <Outlet />
        </div>
      </div>
      <OnboardingTutorial />
    </AppErrorBoundary>
  );
}

// ASPHALON: Wrapper that passes route roomId to ChatContainer
function ChatContainerRoute() {
  const selectedRoomId = useSelectedRoom();
  return (
    <AppErrorBoundary>
      <div className="w-full h-full">
        <ChatContainer selectedRoomId={selectedRoomId} />
      </div>
    </AppErrorBoundary>
  );
}

// ASPHALON: WhatsApp-style router
// - Single /home/ route for ALL chats (DMs + groups)
// - /direct/ redirects to /home/ for backward compatibility
// - Removed /space/ and /explore/ routes entirely
export const createRouter = (clientConfig: ClientConfig, screenSize: ScreenSize) => {
  const { hashRouter } = clientConfig;
  const mobile = screenSize === ScreenSize.Mobile;

  const routes = createRoutesFromElements(
    <Route>
      <Route
        index
        loader={() => {
          if (getFallbackSession()) return redirect(getHomePath());
          const afterLoginPath = getAppPathFromHref(getOriginBaseUrl(), window.location.href);
          if (afterLoginPath) setAfterLoginRedirectPath(afterLoginPath);
          return redirect(getLoginPath());
        }}
      />
      <Route
        loader={() => {
          if (getFallbackSession()) {
            return redirect(getHomePath());
          }

          return null;
        }}
        element={
          <>
            <AuthLayout />
            <UnAuthRouteThemeManager />
          </>
        }
      >
        <Route path={LOGIN_PATH} element={<Login />} />
        <Route path={REGISTER_PATH} element={<Register />} />
        <Route path={RESET_PASSWORD_PATH} element={<ResetPassword />} />
      </Route>

      <Route
        loader={() => {
          if (!getFallbackSession()) {
            const afterLoginPath = getAppPathFromHref(
              getOriginBaseUrl(hashRouter),
              window.location.href
            );
            if (afterLoginPath) setAfterLoginRedirectPath(afterLoginPath);
            return redirect(getLoginPath());
          }
          return null;
        }}
        element={
          <AuthRouteThemeManager>
            <ClientRoot>
              <ClientInitStorageAtom>
                <ClientRoomsNotificationPreferences>
                  <ClientBindAtoms>
                    <ClientNonUIFeatures>
                      <ClientLayout
                        nav={null}
                      >
                        <Outlet />
                      </ClientLayout>
                      <SearchModalRenderer />
                      <UserRoomProfileRenderer />
                      <CreateRoomModalRenderer />
                      <CreateSpaceModalRenderer />
                      <RoomSettingsRenderer />
                      <SpaceSettingsRenderer />
                      <ReceiveSelfDeviceVerification />
                      <AutoRestoreBackupOnVerification />
                    </ClientNonUIFeatures>
                  </ClientBindAtoms>
                </ClientRoomsNotificationPreferences>
              </ClientInitStorageAtom>
            </ClientRoot>
          </AuthRouteThemeManager>
        }
      >
        <Route
          path={HOME_PATH}
          element={<WhatsAppPageLayout />}
        >
          {mobile ? null : <Route index element={<WelcomePage />} />}
          <Route path={_CREATE_PATH} element={<HomeCreateRoom />} />
          <Route path="create-chat/" element={<DirectCreate />} />
          <Route path={_SEARCH_PATH} element={<HomeSearch />} />
          <Route
            path={_ROOM_PATH}
            element={<ChatContainerRoute />}
          />
        </Route>
        {/* Redirect /direct/ to /home/ for backward compatibility */}
        <Route
          path={DIRECT_PATH}
          loader={() => redirect(getHomePath())}
        />
        <Route
          path="/direct/*"
          loader={() => redirect(getHomePath())}
        />
        <Route path={CREATE_PATH} element={<Create />} />
        <Route
          path={INBOX_PATH}
          element={
            <PageRoot
              nav={
                <MobileFriendlyPageNav path={INBOX_PATH}>
                  <Inbox />
                </MobileFriendlyPageNav>
              }
            >
              <Outlet />
            </PageRoot>
          }
        >
          {mobile ? null : (
            <Route
              index
              loader={() => redirect(getInboxNotificationsPath())}
              element={<WelcomePage />}
            />
          )}
          <Route path={_NOTIFICATIONS_PATH} element={<Notifications />} />
          <Route path={_INVITES_PATH} element={<Invites />} />
        </Route>
      </Route>
      <Route path="/*" element={<p>Page not found</p>} />
    </Route>
  );

  if (hashRouter?.enabled) {
    return createHashRouter(routes, { basename: hashRouter.basename });
  }
  return createBrowserRouter(routes, {
    basename: import.meta.env.BASE_URL,
  });
};
