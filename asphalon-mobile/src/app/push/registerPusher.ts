import { MatrixClient } from 'matrix-js-sdk';
import * as Device from 'react-native-device-info';

export async function registerVoIPPusher(
  mx: MatrixClient,
  voipToken: string,
): Promise<void> {
  if (!mx || !voipToken) return;

  try {
    const token = (mx as any).getAccessToken?.();
    const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
    const deviceName = await Device.getModel();
    // No `format` → Synapse sends the full event content to Sygnal, which
    // means sender_display_name reaches Sygnal. Our patched Sygnal
    // (ASPHALON_VOIP_PATCH in apnspushkin.py) hoists that name and the
    // voice/video flag into top-level "caller_name" and "is_video" fields,
    // then strips aps.alert (Apple's PushKit transport rejects pushes with an
    // alert block on .voip topics). AppDelegate reads those top-level fields
    // and the CallKit screen shows the real caller name from frame zero on
    // any cold-start.
    const body = {
      app_id: 'com.asphalon.mobile.voip',
      app_display_name: 'Asphalon VoIP',
      device_display_name: deviceName,
      kind: 'http',
      lang: 'en',
      pushkey: voipToken,
      data: {
        url: 'https://sygnal.example.com/_matrix/push/v1/notify',
        default_payload: {
          aps: {
            sound: 'default',
          },
        },
      },
      append: false,
    };
    const res = await fetch(`${baseUrl}/_matrix/client/v3/pushers/set`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    console.log('[push] VoIP pusher registered');
  } catch (e) {
    console.warn('[push] VoIP pusher registration failed', e);
  }
}

export async function registerAPNsPusher(
  mx: MatrixClient,
  apnsToken: string,
): Promise<void> {
  if (!mx || !apnsToken) return;

  try {
    const token = (mx as any).getAccessToken?.();
    const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
    const deviceName = await Device.getModel();
    const body = {
      app_id: 'com.asphalon.mobile',
      app_display_name: 'Asphalon',
      device_display_name: deviceName,
      kind: 'http',
      lang: 'en',
      pushkey: apnsToken,
      data: {
        url: 'https://sygnal.example.com/_matrix/push/v1/notify',
        format: 'event_id_only',
        default_payload: {
          aps: {
            alert: { title: 'Asphalon', body: 'New message' },
            sound: 'default',
            'mutable-content': 1,
          },
        },
      },
      append: false,
    };
    const res = await fetch(`${baseUrl}/_matrix/client/v3/pushers/set`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    console.log('[push] APNs pusher registered');
  } catch (e) {
    console.warn('[push] APNs pusher registration failed', e);
  }
}
