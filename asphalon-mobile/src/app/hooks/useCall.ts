import { useCallback } from 'react';
import { Alert, Linking } from 'react-native';
import { useAtom } from 'jotai';
import { createNewMatrixCall, CallEvent } from 'matrix-js-sdk';
import { CallState, CallErrorCode } from 'matrix-js-sdk/lib/webrtc/call';
import { useMatrixClient } from './useMatrixClient';
import { callHistoryAtom, activeCallAtom } from './callAtoms';

export type { CallRecord } from './callAtoms';

export function useCall() {
  const mx = useMatrixClient();
  const [activeCall, setActiveCall] = useAtom(activeCallAtom);
  const [, setCallHistory] = useAtom(callHistoryAtom);

  // Pre-fetch TURN credentials and inject into client (needed since we use manual sync)
  const fetchAndInjectTurnServers = useCallback(async () => {
    if (!mx) return;
    try {
      const token = (mx as any).getAccessToken?.();
      const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
      const res = await fetch(`${baseUrl}/_matrix/client/v3/voip/turnServer`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        (mx as any).turnServers = [{
          urls: data.uris || [],
          username: data.username,
          credential: data.password,
        }];
      }
    } catch {
      // TURN fetch failed — call may still work via STUN
    }
  }, [mx]);

  const sendCallMsg = useCallback(async (roomId: string, body: string) => {
    if (!mx) return;
    const token = (mx as any).getAccessToken?.();
    const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
    await fetch(
      `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${Date.now()}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ msgtype: 'm.text', body }),
      }
    ).catch(() => {});
  }, [mx]);

  const prewarmMic = useCallback(async (): Promise<boolean> => {
    try {
      const stream = await (navigator as any).mediaDevices.getUserMedia({ audio: true, video: false });
      const tracks = stream.getTracks?.() ?? [];
      const arr = Array.isArray(tracks) ? tracks : Array.from(tracks as any);
      (arr as any[]).forEach((t: any) => t.stop());
      return true;
    } catch {
      Alert.alert(
        'Microphone Required',
        'Please enable microphone access in Settings to make calls.',
        [{ text: 'Cancel', style: 'cancel' }, { text: 'Settings', onPress: () => Linking.openSettings() }]
      );
      return false;
    }
  }, []);

  const ensureCallEventHandler = useCallback(async () => {
    if (!mx) return;
    const c = mx as any;
    if (c.callEventHandler) return;
    const { CallEventHandler } = await import('matrix-js-sdk/lib/webrtc/callEventHandler');
    c.callEventHandler = new CallEventHandler(mx);
    c.callEventHandler.start();
  }, [mx]);

  const startVoiceCall = useCallback(
    async (roomId: string) => {
      if (!mx) return;
      try {
        if (!(await prewarmMic())) return;
        await ensureCallEventHandler();
        await fetchAndInjectTurnServers();
        const call = createNewMatrixCall(mx, roomId);
        if (!call) {
          Alert.alert('Error', 'Could not create call. WebRTC may not be supported on this device.');
          return;
        }
        await call.placeVoiceCall();
        if ((call as any).state === CallState.Ended) return;
        setActiveCall(call);

        const room = mx.getRoom(roomId);
        const roomName = room?.name || roomId;

        setCallHistory((prev) => {
          const safe = Array.isArray(prev) ? prev : [];
          return [
            {
              id: call.callId,
              roomId,
              roomName,
              type: 'voice' as const,
              direction: 'outgoing' as const,
              startedAt: new Date().toISOString(),
              status: 'ongoing' as const,
            },
            ...safe,
          ];
        });

        let wasConnected = false;
        let callStartTime = 0;
        call.on(CallEvent.State, (state: CallState) => {
          if (state === CallState.Connected) {
            wasConnected = true;
            callStartTime = Date.now();
          }
          if (state === CallState.Ended) {
            setActiveCall(null);
            setCallHistory((prev) => {
              const safe = Array.isArray(prev) ? prev : [];
              return safe.map((r) =>
                r.id === call.callId ? { ...r, endedAt: new Date().toISOString(), status: 'answered' as const } : r
              );
            });
            if (wasConnected && callStartTime) {
              const secs = Math.floor((Date.now() - callStartTime) / 1000);
              const dur = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
              sendCallMsg(roomId, `📞 Voice call ended • ${dur}`);
            } else {
              sendCallMsg(roomId, '📞 Missed voice call');
            }
          }
        });
      } catch (error: any) {
        console.error('[call] placeVoiceCall error:', error?.message, '\n', error?.stack);
        Alert.alert('Call Failed', error.message || 'Failed to start voice call');
      }
    },
    [mx, setCallHistory, prewarmMic, sendCallMsg, ensureCallEventHandler]
  );

  const startVideoCall = useCallback(
    async (roomId: string) => {
      if (!mx) return;
      try {
        if (!(await prewarmMic())) return;
        await ensureCallEventHandler();
        await fetchAndInjectTurnServers();
        const call = createNewMatrixCall(mx, roomId);
        if (!call) {
          Alert.alert('Error', 'Could not create call. WebRTC may not be supported on this device.');
          return;
        }
        await call.placeVideoCall();
        if ((call as any).state === CallState.Ended) return;
        setActiveCall(call);

        const room = mx.getRoom(roomId);
        const roomName = room?.name || roomId;

        setCallHistory((prev) => {
          const safe = Array.isArray(prev) ? prev : [];
          return [
            {
              id: call.callId,
              roomId,
              roomName,
              type: 'video' as const,
              direction: 'outgoing' as const,
              startedAt: new Date().toISOString(),
              status: 'ongoing' as const,
            },
            ...safe,
          ];
        });

        let wasConnected = false;
        let callStartTime = 0;
        call.on(CallEvent.State, (state: CallState) => {
          if (state === CallState.Connected) {
            wasConnected = true;
            callStartTime = Date.now();
          }
          if (state === CallState.Ended) {
            setActiveCall(null);
            setCallHistory((prev) => {
              const safe = Array.isArray(prev) ? prev : [];
              return safe.map((r) =>
                r.id === call.callId ? { ...r, endedAt: new Date().toISOString(), status: 'answered' as const } : r
              );
            });
            if (wasConnected && callStartTime) {
              const secs = Math.floor((Date.now() - callStartTime) / 1000);
              const dur = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
              sendCallMsg(roomId, `📞 Video call ended • ${dur}`);
            } else {
              sendCallMsg(roomId, '📞 Missed video call');
            }
          }
        });
      } catch (error: any) {
        console.error('[call] placeVideoCall error:', error?.message, '\n', error?.stack);
        Alert.alert('Call Failed', error.message || 'Failed to start video call');
      }
    },
    [mx, setCallHistory, prewarmMic, sendCallMsg, ensureCallEventHandler]
  );

  const endCall = useCallback(() => {
    if (activeCall) {
      activeCall.hangup(CallErrorCode.UserHangup, false);
      setActiveCall(null);
    }
  }, [activeCall]);

  return { startVoiceCall, startVideoCall, activeCall, endCall };
}
