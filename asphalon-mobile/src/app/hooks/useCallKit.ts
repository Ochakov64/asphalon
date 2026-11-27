import { useEffect, useRef } from 'react';
import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { CallEvent } from 'matrix-js-sdk';
import { CallState, CallErrorCode } from 'matrix-js-sdk/lib/webrtc/call';
import { useAtom } from 'jotai';
import { useMatrixClient } from './useMatrixClient';
import { incomingCallAtom, activeCallAtom } from './callAtoms';
import { getShortUsername } from '@asphalon/shared';

const voipBridge = NativeModules.VoIPBridge ?? null;
const voipEmitter = voipBridge && Platform.OS === 'ios' ? new NativeEventEmitter(voipBridge) : null;

type PendingKitCall = {
  uuid: string;
  roomId: string;
  callerName: string;
  isVideo: boolean;
  // Set once the user has tapped Accept on the CallKit UI but the matrix
  // m.call.invite has not yet arrived via sync.
  answered: boolean;
};

// Module-level so cold-start events delivered before any React subscriber are
// not lost. Matched against MatrixCalls by roomId once sync delivers them.
const pending: Map<string, PendingKitCall> = new Map();
const listeners = new Set<() => void>();

if (voipEmitter) {
  voipEmitter.addListener('callKitIncoming', (data: any) => {
    if (!data?.uuid || !data?.roomId) return;
    pending.set(data.roomId, {
      uuid: data.uuid,
      roomId: data.roomId,
      callerName: data.callerName || 'Asphalon Caller',
      isVideo: !!data.isVideo,
      answered: false,
    });
    listeners.forEach((fn) => fn());
  });
  voipEmitter.addListener('callKitAnswered', (data: any) => {
    if (!data?.uuid) return;
    for (const [rid, p] of pending) {
      if (p.uuid === data.uuid) {
        pending.set(rid, { ...p, answered: true });
        break;
      }
    }
    listeners.forEach((fn) => fn());
  });
  voipEmitter.addListener('callKitEnded', (data: any) => {
    if (!data?.uuid) return;
    for (const [rid, p] of pending) {
      if (p.uuid === data.uuid) {
        pending.delete(rid);
        break;
      }
    }
    listeners.forEach((fn) => fn());
  });
}

export function useCallKit() {
  const mx = useMatrixClient();
  const [, setIncoming] = useAtom(incomingCallAtom);
  const [, setActive] = useAtom(activeCallAtom);
  const boundCalls = useRef<Map<string, any>>(new Map()); // uuid → MatrixCall

  useEffect(() => {
    if (!mx) return;
    const callKitAvailable = Platform.OS === 'ios' && !!voipBridge;

    // Pick the most user-friendly name for a room: for a 1:1 DM, the partner's
    // display name; for a named room, the room name; otherwise the short form
    // of the user ID. Never show "@alice:matrix.example.com" — strip to "alice".
    const friendly = (s: string | undefined | null) =>
      s && s.startsWith('@') && s.includes(':') ? getShortUsername(s) : (s || '');
    const resolveCallerName = (roomId: string): string => {
      const room = mx.getRoom?.(roomId);
      if (!room) return getShortUsername(roomId);
      const me = mx.getUserId?.();
      const members = room.getJoinedMembers?.() ?? [];
      if (members.length === 2) {
        const other = members.find((m: any) => m.userId !== me);
        const memberName = friendly(other?.name);
        if (memberName) return memberName;
        const otherUserId = other?.userId;
        if (otherUserId) {
          const dn = mx.getUser?.(otherUserId)?.displayName;
          return friendly(dn) || getShortUsername(otherUserId);
        }
      }
      return friendly(room.name) || getShortUsername(roomId);
    };

    const refreshCallKitName = (uuid: string, roomId: string, isVideo: boolean) => {
      if (!callKitAvailable) return;
      const name = resolveCallerName(roomId);
      voipBridge.updateCallKitName?.(uuid, name, isVideo);
    };

    // For any pending CallKit calls that arrived before mx was ready (cold
    // start), refresh their names now that the room data is available.
    if (callKitAvailable) {
      for (const p of pending.values()) {
        refreshCallKitName(p.uuid, p.roomId, p.isVideo);
      }
    }

    const tryBindCall = (call: any) => {
      if (!callKitAvailable) return false;
      const roomId = call?.roomId;
      if (!roomId) return false;
      const p = pending.get(roomId);
      if (!p) return false;

      boundCalls.current.set(p.uuid, call);
      // Now that we have the actual MatrixCall, the opponent member is
      // populated. This is usually richer than the room-membership lookup
      // (e.g. it picks up the live presence display name).
      const opponentName = friendly(call.getOpponentMember?.()?.name)
        || resolveCallerName(roomId);
      voipBridge.updateCallKitName?.(
        p.uuid,
        opponentName,
        call.type === 'video' || p.isVideo,
      );

      // Drive CallKit UI off the matrix call's lifecycle so the system overlay
      // dismisses automatically when the call connects, ends, or is declined.
      const onState = (state: CallState) => {
        if (state === CallState.Connected) {
          voipBridge.reportCallConnected?.(p.uuid);
        } else if (state === CallState.Ended) {
          voipBridge.endCallKitCall?.(p.uuid, 'remoteEnded');
          boundCalls.current.delete(p.uuid);
          pending.delete(roomId);
        }
      };
      call.on(CallEvent.State, onState);

      if (p.answered) {
        // User already accepted on the lock screen before sync brought the
        // invite in. Answer immediately and skip our in-app overlay.
        try { call.answer(); } catch { /* call already gone */ }
        setActive(call);
      } else {
        // Push showed CallKit but user has not acted yet. CallKit IS the UI;
        // suppress our React overlay so we do not stack two ringers.
        setIncoming(null);
      }
      return true;
    };

    const handleIncoming = (call: any) => {
      const wasBound = tryBindCall(call);
      if (!wasBound) {
        // No CallKit push (foreground call invite via sync) — fall back to
        // our in-app overlay.
        setIncoming(call);
      }
    };

    // Re-evaluate when a CallKit event arrives after the matrix call already
    // exists (e.g. CallKit answer race) and refresh CallKit's caller name for
    // any newly-pushed pending call now that we know who it is.
    const onPendingChanged = () => {
      if (callKitAvailable) {
        for (const p of pending.values()) {
          refreshCallKitName(p.uuid, p.roomId, p.isVideo);
        }
      }
      for (const [uuid, call] of boundCalls.current) {
        const roomId = call?.roomId;
        const p = roomId ? pending.get(roomId) : null;
        if (p?.answered && (call.state === CallState.Ringing || call.state === CallState.Fledgling)) {
          try { call.answer(); } catch { /* ignore */ }
          setActive(call);
        }
        if (!p && call?.state !== CallState.Ended) {
          // CallKit ended the call (user tapped Decline on the system UI)
          try { call.hangup(CallErrorCode.UserHangup, false); } catch { /* ignore */ }
          boundCalls.current.delete(uuid);
        }
      }
    };
    listeners.add(onPendingChanged);

    mx.on('Call.incoming' as any, handleIncoming);
    return () => {
      mx.off('Call.incoming' as any, handleIncoming);
      listeners.delete(onPendingChanged);
    };
  }, [mx, setIncoming, setActive]);
}
