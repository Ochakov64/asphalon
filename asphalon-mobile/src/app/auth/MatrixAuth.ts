// Import polyfills BEFORE matrix-js-sdk
import '../../polyfills';

import * as sdk from 'matrix-js-sdk';
import { MATRIX_CONFIG } from '../../config/matrix';

// Custom fetch that cleans URLs for React Native iOS
export const cleanFetch = async (
  input: any,
  init?: any
): Promise<Response> => {
  let url: string;

  // Extract URL from various input types
  if (typeof input === 'string') {
    url = input;
  } else if (input && input.url) {
    url = input.url;
  } else {
    url = String(input);
  }

  // Remove trailing /? (empty query string)
  let cleanUrl = url.replace(/\/\?$/, '');

  // Fix: Some v3 endpoints need trailing slash before query params
  // e.g., /pushrules?_=123 -> /pushrules/?_=123
  const endpointsNeedingSlash = ['/pushrules', '/filter', '/rooms'];
  for (const endpoint of endpointsNeedingSlash) {
    const pattern = new RegExp(`(${endpoint})(\\?)`);
    if (pattern.test(cleanUrl)) {
      cleanUrl = cleanUrl.replace(pattern, '$1/$2');
    }
  }

  return fetch(cleanUrl, init);
};

export async function loginToMatrix(
  username: string,
  password: string
): Promise<sdk.MatrixClient> {
  try {
    // Ensure username doesn't include :homeserver domain
    const cleanUsername = username.includes(':') ? username.split(':')[0].replace('@', '') : username;

    // Make login request manually to avoid SDK's URL building issues
    const loginUrl = `${MATRIX_CONFIG.homeserverUrl}/_matrix/client/v3/login`;

    const loginResponse = await fetch(loginUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'm.login.password',
        identifier: {
          type: 'm.id.user',
          user: cleanUsername,
        },
        password: password,
        initial_device_display_name: 'Asphalon Mobile',
      }),
    });

    if (!loginResponse.ok) {
      const errorData = await loginResponse.json().catch(() => ({}));
      throw new Error(errorData.error || 'Invalid username or password');
    }

    const response = await loginResponse.json();

    const authenticatedClient = sdk.createClient({
      baseUrl: MATRIX_CONFIG.homeserverUrl,
      accessToken: response.access_token,
      userId: response.user_id,
      deviceId: response.device_id,
      fetchFn: cleanFetch as any,
    });

    // Manual sync since SDK sync has issues with pushrules 404
    const syncUrl = `${MATRIX_CONFIG.homeserverUrl}/_matrix/client/v3/sync?timeout=0`;
    const syncResponse = await fetch(syncUrl, {
      headers: {
        'Authorization': `Bearer ${response.access_token}`,
      },
    });

    if (syncResponse.ok) {
      const syncData = await syncResponse.json();

      // Process joined rooms
      const joinedRooms = syncData.rooms?.join || {};
      const roomIds = Object.keys(joinedRooms);

      // Fetch full state for each room to get proper names
      const roomNames: Record<string, string> = {};
      for (const roomId of roomIds) {
        try {
          const stateUrl = `${MATRIX_CONFIG.homeserverUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/state`;
          const stateResponse = await fetch(stateUrl, {
            headers: {
              'Authorization': `Bearer ${response.access_token}`,
            },
          });

          if (stateResponse.ok) {
            const stateEvents = await stateResponse.json();

            // Find room name
            const nameEvent = stateEvents.find((e: any) => e.type === 'm.room.name');
            if (nameEvent?.content?.name) {
              roomNames[roomId] = nameEvent.content.name;
            } else {
              // For DMs, get the other member's display name
              const memberEvents = stateEvents.filter(
                (e: any) => e.type === 'm.room.member' && e.content?.membership === 'join'
              );
              const otherMember = memberEvents.find(
                (e: any) => e.state_key !== response.user_id
              );
              if (otherMember?.content?.displayname) {
                roomNames[roomId] = otherMember.content.displayname;
              } else if (otherMember?.state_key) {
                roomNames[roomId] = otherMember.state_key.split(':')[0].replace('@', '');
              }
            }

            // Store the full state events on the room data
            if (!joinedRooms[roomId].state) {
              joinedRooms[roomId].state = { events: [] };
            }
            joinedRooms[roomId].state.events = stateEvents;
          }
        } catch {
          // Failed to fetch state for room — skip
        }
      }

      // Deduplicate and sort rooms by latest timeline event (most recent first)
      const uniqueRoomIds = Array.from(new Set(roomIds));
      uniqueRoomIds.sort((a, b) => {
        const aEvents = joinedRooms[a]?.timeline?.events || [];
        const bEvents = joinedRooms[b]?.timeline?.events || [];
        const aTs = aEvents.length > 0 ? aEvents[aEvents.length - 1].origin_server_ts : 0;
        const bTs = bEvents.length > 0 ? bEvents[bEvents.length - 1].origin_server_ts : 0;
        return bTs - aTs;
      });

      // Store sync data and room names for the client to use
      (authenticatedClient as any)._syncData = syncData;
      (authenticatedClient as any)._manualRooms = uniqueRoomIds;
      (authenticatedClient as any)._roomNames = roomNames;
    }

    return authenticatedClient;
  } catch (error: any) {
    throw new Error(error.message || 'Login failed');
  }
}

export async function registerToMatrix(
  username: string,
  password: string
): Promise<{ user_id: string }> {
  const cleanUsername = username.includes(':')
    ? username.split(':')[0].replace('@', '')
    : username;

  const body = {
    username: cleanUsername,
    password,
    initial_device_display_name: 'Asphalon Mobile',
  };

  // Step 1: initial request to get UIAA session
  const res1 = await fetch(
    `${MATRIX_CONFIG.homeserverUrl}/_matrix/client/v3/register`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  if (res1.ok) return res1.json();

  if (res1.status !== 401) {
    const err = await res1.json().catch(() => ({}));
    throw new Error(err.error || 'Registration failed');
  }

  const uiaaData = await res1.json();
  const session = uiaaData.session;
  if (!session) throw new Error('Server did not return UIAA session');

  // Step 2: complete with dummy auth
  const res2 = await fetch(
    `${MATRIX_CONFIG.homeserverUrl}/_matrix/client/v3/register`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...body,
        auth: { type: 'm.login.dummy', session },
      }),
    }
  );

  if (!res2.ok) {
    const err = await res2.json().catch(() => ({}));
    throw new Error(err.error || 'Registration failed');
  }

  return res2.json();
}

/**
 * Light login just to obtain an access token (e.g. for phone registration after sign-up).
 */
export async function loginAfterRegister(
  username: string,
  password: string
): Promise<{ access_token: string }> {
  const cleanUsername = username.includes(':')
    ? username.split(':')[0].replace('@', '')
    : username;
  const res = await fetch(
    `${MATRIX_CONFIG.homeserverUrl}/_matrix/client/v3/login`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'm.login.password',
        identifier: { type: 'm.id.user', user: cleanUsername },
        password,
      }),
    }
  );
  if (!res.ok) throw new Error('Login after register failed');
  return res.json();
}

export async function logout(client: sdk.MatrixClient): Promise<void> {
  try {
    await client.logout();
    client.stopClient();
  } catch {
    throw new Error('Logout failed');
  }
}
