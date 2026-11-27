import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, Platform, Modal, ActivityIndicator, NativeModules, AppState, Image } from 'react-native';
import ErrorBoundary from './app/components/ErrorBoundary';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as sdk from 'matrix-js-sdk';
import { useAtom } from 'jotai';
import { activeCallAtom } from './app/hooks/callAtoms';
import { useCallKit } from './app/hooks/useCallKit';
import CallScreen from './app/screens/CallScreen';
import IncomingCallOverlay from './app/components/IncomingCallOverlay';
import { usePushTokens } from './app/hooks/usePushTokens';
import { useFCMToken } from './app/hooks/useFCMToken';
import Svg, { Path, Circle } from 'react-native-svg';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MatrixClient, SyncState } from 'matrix-js-sdk';
import { Provider as JotaiProvider } from 'jotai';
import { MatrixClientProvider, useMatrixClient } from './app/hooks/useMatrixClient';
import LoginScreen from './app/auth/LoginScreen';
import RegisterScreen from './app/auth/RegisterScreen';
import ChatsTab from './app/tabs/ChatsTab';
import ContactsTab from './app/tabs/ContactsTab';
import CallsTab from './app/tabs/CallsTab';
import SettingsTab from './app/tabs/SettingsTab';
import WebTab from './app/tabs/WebTab';
import NotificationsScreen from './app/tabs/settings/NotificationsScreen';
import PrivacyScreen from './app/tabs/settings/PrivacyScreen';
import StorageScreen from './app/tabs/settings/StorageScreen';
import HelpScreen from './app/tabs/settings/HelpScreen';
import AccountScreen from './app/tabs/settings/AccountScreen';
import AboutScreen from './app/tabs/settings/AboutScreen';
import NewGroupScreen from './app/tabs/NewGroupScreen';
import AdminScreen from './app/screens/AdminScreen';
import ChatInfoScreen from './app/screens/ChatInfoScreen';
import ChatContainer from './app/whatsapp-ui/components/chat/ChatContainer';
import ThemesScreen from './app/screens/ThemesScreen';
import ImportChatScreen from './app/screens/ImportChatScreen';
import { colors } from './app/whatsapp-ui/theme/colors';
import { initI18n } from './i18n';
import { cleanFetch } from './app/auth/MatrixAuth';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Main: undefined;
  Chat: { roomId: string };
  Notifications: undefined;
  Privacy: undefined;
  Storage: undefined;
  Help: undefined;
  Account: undefined;
  About: undefined;
  NewGroup: undefined;
  Web: undefined;
  Admin: undefined;
  Themes: undefined;
  ImportChat: { roomId: string };
  ChatInfo: { roomId: string; roomName: string; isGroup: boolean };
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

type IconProps = { color: string; size: number };

const ChatsIcon = ({ color, size }: IconProps) => (
  <View style={{ width: size, height: size }}>
    {/* Bubble body */}
    <View style={{
      position: 'absolute', top: 0, left: 0,
      width: size * 0.9, height: size * 0.72,
      borderRadius: size * 0.18, borderWidth: 2, borderColor: color,
    }} />
    {/* Tail pointing bottom-left */}
    <View style={{
      position: 'absolute', bottom: size * 0.08, left: size * 0.08,
      width: 0, height: 0,
      borderTopWidth: size * 0.22, borderRightWidth: size * 0.18,
      borderTopColor: color, borderRightColor: 'transparent',
    }} />
  </View>
);

const ContactsIcon = ({ color, size }: IconProps) => (
  <View style={{ width: size, height: size, alignItems: 'center', paddingTop: 2 }}>
    <View style={{
      width: size * 0.38, height: size * 0.38,
      borderRadius: size * 0.19, borderWidth: 2, borderColor: color,
    }} />
    <View style={{
      marginTop: 2, width: size * 0.72, height: size * 0.36,
      borderTopLeftRadius: size * 0.36, borderTopRightRadius: size * 0.36,
      borderWidth: 2, borderBottomWidth: 0, borderColor: color,
    }} />
  </View>
);

const CallsIcon = ({ color, size }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.64 3.4 2 2 0 0 1 3.62 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.13 6.13l.95-.95a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </Svg>
);

const SettingsIcon = ({ color, size }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={3} />
    <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </Svg>
);

const WebIcon = ({ color, size }: IconProps) => (
  <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{
      width: size * 0.78, height: size * 0.78,
      borderRadius: size * 0.39, borderWidth: 2, borderColor: color,
    }} />
    <View style={{
      position: 'absolute', width: size * 0.78, height: 1.5, backgroundColor: color,
    }} />
    <View style={{
      position: 'absolute', width: 1.5, height: size * 0.78, backgroundColor: color,
    }} />
  </View>
);

function MainTabs({ allChats }: { allChats: string[] }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, React.ComponentType<IconProps>> = {
            Settings: SettingsIcon,
            Contacts: ContactsIcon,
            Calls: CallsIcon,
            Chats: ChatsIcon,
            Web: WebIcon,
          };
          const Icon = icons[route.name];
          return Icon ? <Icon color={color} size={size} /> : null;
        },
        tabBarActiveTintColor: colors.green_1,
        tabBarInactiveTintColor: colors.dark_text_2,
        tabBarStyle: {
          backgroundColor: colors.dark_bg_1,
          borderTopColor: colors.dark_border_1,
          borderTopWidth: 1,
          paddingTop: 8,
          paddingBottom: 8,
          height: 65,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      })}
    >
      <Tab.Screen name="Settings" component={SettingsTab} />
      <Tab.Screen name="Contacts" component={ContactsTab} />
      <Tab.Screen name="Calls" component={CallsTab} />
      <Tab.Screen name="Chats">
        {() => <ChatsTab allChats={allChats} />}
      </Tab.Screen>
      <Tab.Screen name="Web" component={WebTab} />
    </Tab.Navigator>
  );
}

const SESSION_KEY = '@asphalon/session';

async function restoreSession(): Promise<MatrixClient | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { baseUrl, accessToken, userId, deviceId } = JSON.parse(raw);
    if (!accessToken || !userId) return null;

    const authenticatedClient = sdk.createClient({
      baseUrl, accessToken, userId, deviceId,
      fetchFn: cleanFetch as any,
    });

    // Re-sync
    const syncUrl = `${baseUrl}/_matrix/client/v3/sync?timeout=0`;
    const syncRes = await fetch(syncUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!syncRes.ok) {
      // Token expired — clear session
      await AsyncStorage.removeItem(SESSION_KEY);
      return null;
    }
    const syncData = await syncRes.json();
    const joinedRooms = syncData.rooms?.join || {};
    const roomIds = Object.keys(joinedRooms);

    const roomNames: Record<string, string> = {};
    for (const roomId of roomIds) {
      try {
        const stateRes = await fetch(`${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/state`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (stateRes.ok) {
          const stateEvents = await stateRes.json();
          const nameEvent = stateEvents.find((e: any) => e.type === 'm.room.name');
          if (nameEvent?.content?.name) {
            roomNames[roomId] = nameEvent.content.name;
          } else {
            const otherMember = stateEvents
              .filter((e: any) => e.type === 'm.room.member' && e.content?.membership === 'join')
              .find((e: any) => e.state_key !== userId);
            if (otherMember?.content?.displayname) roomNames[roomId] = otherMember.content.displayname;
            else if (otherMember?.state_key) roomNames[roomId] = otherMember.state_key.split(':')[0].replace('@', '');
          }
          if (!joinedRooms[roomId].state) joinedRooms[roomId].state = { events: [] };
          joinedRooms[roomId].state.events = stateEvents;
        }
      } catch { /* skip */ }
    }

    const uniqueRoomIds = Array.from(new Set(roomIds));
    uniqueRoomIds.sort((a, b) => {
      const aTs = joinedRooms[a]?.timeline?.events?.slice(-1)[0]?.origin_server_ts || 0;
      const bTs = joinedRooms[b]?.timeline?.events?.slice(-1)[0]?.origin_server_ts || 0;
      return bTs - aTs;
    });

    (authenticatedClient as any)._syncData = syncData;
    (authenticatedClient as any)._manualRooms = uniqueRoomIds;
    (authenticatedClient as any)._roomNames = roomNames;

    return authenticatedClient;
  } catch {
    return null;
  }
}

function App(): React.JSX.Element {
  const [client, setClient] = useState<MatrixClient | null>(null);
  const [allChats, setAllChats] = useState<string[]>([]);
  const [syncState, setSyncState] = useState<string>('');
  const [restoring, setRestoring] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  // Restore session and initialize i18n on app launch
  useEffect(() => {
    let cancelled = false;

    Promise.resolve()
      .then(() => initI18n().catch(() => {}))
      .then(() => restoreSession())
      .then(async (restoredClient) => {
        if (cancelled) return;
        if (restoredClient) {
          try {
            if (!(restoredClient as any).clientRunning) {
              await restoredClient.startClient({ initialSyncLimit: 30 });
            }
          } catch (e) {
            console.warn('[App] startClient failed', e);
          }
          setClient(restoredClient);
        }
        setRestoring(false);
      })
      .catch(e => {
        if (!cancelled) {
          console.warn('[App] Init failed', e);
          setInitError(String(e?.message || e));
          setRestoring(false);
        }
      });

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!client) return;

    const updateRooms = () => {
      // First try SDK rooms — deduplicate by roomId, filter solo rooms, sort by last active
      const sdkRooms = client.getRooms();
      if (sdkRooms.length > 0) {
        const myUserId = client.getUserId();
        const unique = Array.from(new Map(sdkRooms.map(r => [r.roomId, r])).values())
          .filter(r => {
            const joined = r.getJoinedMembers();
            // Keep rooms with other members, or rooms we're invited to, or groups
            return joined.some(m => m.userId !== myUserId) || r.getMyMembership() === 'invite';
          });
        unique.sort((a, b) => b.getLastActiveTimestamp() - a.getLastActiveTimestamp());
        setAllChats(unique.map(r => r.roomId));
        return;
      }

      // Fall back to manually fetched rooms (already deduped + sorted in MatrixAuth)
      const manualRooms = (client as any)._manualRooms as string[] | undefined;
      if (manualRooms?.length) {
        setAllChats(Array.from(new Set(manualRooms)));
      }
    };

    const handleSync = (state: string, _prevState: string | null, data: any) => {
      if (data?.error) { /* sync error — handled silently */ }
      setSyncState(state);
      if (state === 'PREPARED' || state === 'SYNCING') {
        updateRooms();
        // Update app icon badge with total unread count
        try {
          const totalUnread = client.getRooms().reduce((sum, room) => {
            return sum + (room.getUnreadNotificationCount() ?? 0);
          }, 0);
          NativeModules.VoIPBridge?.setBadgeCount?.(totalUnread);
        } catch { /* ignore badge errors */ }
      }
    };

    // Also listen for room events
    const handleRoom = (_room: any) => { updateRooms(); };

    client.on('sync' as any, handleSync);
    client.on('Room' as any, handleRoom);

    // Poll for rooms every 2 seconds for first 10 seconds
    const pollInterval = setInterval(() => {
      const rooms = client.getRooms();
      if (rooms.length > 0) {
        updateRooms();
        clearInterval(pollInterval);
      }
    }, 2000);

    // Clear poll after 10 seconds
    setTimeout(() => clearInterval(pollInterval), 10000);

    // Initial load - check both sync state and manual rooms
    const syncState = client.getSyncState();
    updateRooms();

    if (syncState === 'PREPARED' || syncState === 'SYNCING') {
      updateRooms();
    }

    return () => {
      client.off('sync' as any, handleSync);
      client.off('Room' as any, handleRoom);
      clearInterval(pollInterval);
    };
  }, [client]);

  const handleLoginSuccess = async (newClient: MatrixClient) => {
    // Persist session so we stay logged in after app close
    AsyncStorage.setItem(SESSION_KEY, JSON.stringify({
      baseUrl: (newClient as any).baseUrl || 'https://matrix.example.com',
      accessToken: (newClient as any).getAccessToken?.(),
      userId: newClient.getUserId(),
      deviceId: newClient.getDeviceId?.(),
    })).catch(() => {});
    try {
      if (!(newClient as any).clientRunning) {
        await newClient.startClient({ initialSyncLimit: 30 });
      }
    } catch (e) {
      console.warn('[App] startClient failed on login', e);
    }
    setClient(newClient);
  };

  const handleLogout = () => {
    AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
    setClient(null);
  };

  if (initError) {
    return (
      <View style={{ flex: 1, backgroundColor: '#1a1a1a', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ color: 'red', fontSize: 16, fontWeight: '700', marginBottom: 12 }}>Init Error</Text>
        <Text style={{ color: 'white', fontSize: 12, textAlign: 'center' }}>{initError}</Text>
      </View>
    );
  }

  if (restoring) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.dark_bg_1, justifyContent: 'center', alignItems: 'center' }}>
        <Image
          source={require('./assets/asphalon-logo.png')}
          style={{ width: 160, height: 160, marginBottom: 32 }}
          resizeMode="contain"
        />
        <ActivityIndicator color="#808CC2" size="small" />
      </View>
    );
  }

  return (
    <JotaiProvider>
      <MatrixClientProvider client={client}>
        <StatusBar barStyle="light-content" backgroundColor={colors.dark_bg_1} />
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              cardStyle: { backgroundColor: colors.dark_bg_1 },
            }}
          >
            {!client ? (
              <>
                <Stack.Screen name="Login">
                  {({ navigation }) => (
                    <LoginScreen
                      onLoginSuccess={handleLoginSuccess}
                      onRegisterPress={() => navigation.navigate('Register')}
                    />
                  )}
                </Stack.Screen>
                <Stack.Screen name="Register">
                  {({ navigation }) => (
                    <RegisterScreen
                      onRegisterSuccess={() => navigation.navigate('Login')}
                      onBackToLogin={() => navigation.navigate('Login')}
                    />
                  )}
                </Stack.Screen>
              </>
            ) : (
              <>
                <Stack.Screen name="Main" options={{ animation: 'none' }}>
                  {() => <MainTabs allChats={allChats} />}
                </Stack.Screen>
                <Stack.Screen
                  name="Chat"
                  options={{ gestureEnabled: true }}
                >
                  {({ route }) => (
                    <ChatContainer selectedRoomId={route.params.roomId} />
                  )}
                </Stack.Screen>
                <Stack.Screen name="Notifications" options={{ gestureEnabled: true }}>
                  {() => <NotificationsScreen />}
                </Stack.Screen>
                <Stack.Screen name="Privacy" options={{ gestureEnabled: true }}>
                  {() => <PrivacyScreen />}
                </Stack.Screen>
                <Stack.Screen name="Storage" options={{ gestureEnabled: true }}>
                  {() => <StorageScreen />}
                </Stack.Screen>
                <Stack.Screen name="Help" options={{ gestureEnabled: true }}>
                  {() => <HelpScreen />}
                </Stack.Screen>
                <Stack.Screen name="NewGroup" options={{ gestureEnabled: true }}>
                  {() => <NewGroupScreen />}
                </Stack.Screen>
                <Stack.Screen name="Account" options={{ gestureEnabled: true }}>
                  {() => <AccountScreen />}
                </Stack.Screen>
                <Stack.Screen name="About" options={{ gestureEnabled: true }}>
                  {() => <AboutScreen />}
                </Stack.Screen>
                <Stack.Screen name="Admin" options={{ gestureEnabled: true }}>
                  {() => <AdminScreen />}
                </Stack.Screen>
                <Stack.Screen name="Themes" options={{ gestureEnabled: true }}>
                  {() => <ThemesScreen />}
                </Stack.Screen>
                <Stack.Screen name="ImportChat" options={{ gestureEnabled: true }}>
                  {() => <ImportChatScreen />}
                </Stack.Screen>
                <Stack.Screen name="ChatInfo" options={{ gestureEnabled: true }}>
                  {() => <ChatInfoScreen />}
                </Stack.Screen>
              </>
            )}
          </Stack.Navigator>
        </NavigationContainer>
        <GlobalCallListener />
        <PushTokenListener />
        <FCMTokenListener />
        <BadgeReset />
        <IncomingCallOverlay />
        <CallOverlay />
      </MatrixClientProvider>
    </JotaiProvider>
  );
}

function GlobalCallListener() {
  // useCallKit handles iOS PushKit/CallKit integration AND falls back to the
  // plain Call.incoming → IncomingCallOverlay path on Android (or when CallKit
  // isn't available).
  useCallKit();
  return null;
}

function PushTokenListener() {
  usePushTokens();
  return null;
}

function FCMTokenListener() {
  useFCMToken();
  return null;
}

// Reset the iOS app-icon badge whenever the user foregrounds the app. Without
// this, every APNs push with aps.badge ticks the count up and it never goes
// back down even after the user has opened the app and read everything.
function BadgeReset() {
  useEffect(() => {
    const reset = () => NativeModules.VoIPBridge?.setBadgeCount?.(0);
    reset();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reset();
    });
    return () => sub.remove();
  }, []);
  return null;
}

function CallOverlay() {
  const [activeCall] = useAtom(activeCallAtom);
  return (
    <Modal visible={!!activeCall} animationType="slide" presentationStyle="fullScreen">
      <CallScreen />
    </Modal>
  );
}

export default function AppWithBoundary() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
