import { useEffect } from 'react';
import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { useMatrixClient } from './useMatrixClient';
import { registerVoIPPusher, registerAPNsPusher } from '../push/registerPusher';

const voipBridge = NativeModules.VoIPBridge ?? null;
const voipEmitter = voipBridge ? new NativeEventEmitter(voipBridge) : null;

// Tokens can arrive before mx is ready — cache them module-level so no token is lost.
let cachedVoIPToken: string | null = null;
let cachedAPNsToken: string | null = null;

if (voipEmitter) {
  voipEmitter.addListener('voipTokenReceived', (data) => {
    cachedVoIPToken = data.token;
  });
  voipEmitter.addListener('apnsTokenReceived', (data) => {
    cachedAPNsToken = data.token;
  });
}

export function usePushTokens() {
  const mx = useMatrixClient();

  useEffect(() => {
    if (!mx || Platform.OS !== 'ios' || !voipEmitter) return;

    // Register any tokens that arrived before mx was ready.
    if (cachedVoIPToken) {
      console.log('[push] VoIP token (cached):', cachedVoIPToken.substring(0, 16) + '...');
      registerVoIPPusher(mx, cachedVoIPToken).catch(e => console.warn('[push] VoIP registration failed', e));
    }
    if (cachedAPNsToken) {
      console.log('[push] APNs token (cached):', cachedAPNsToken.substring(0, 16) + '...');
      registerAPNsPusher(mx, cachedAPNsToken).catch(e => console.warn('[push] APNs registration failed', e));
    }

    // Also register any future token refreshes.
    const voipSub = voipEmitter.addListener('voipTokenReceived', (data) => {
      console.log('[push] VoIP token received:', data.token?.substring(0, 16) + '...');
      cachedVoIPToken = data.token;
      registerVoIPPusher(mx, data.token).catch(e => console.warn('[push] VoIP registration failed', e));
    });
    const apnsSub = voipEmitter.addListener('apnsTokenReceived', (data) => {
      console.log('[push] APNs token received:', data.token?.substring(0, 16) + '...');
      cachedAPNsToken = data.token;
      registerAPNsPusher(mx, data.token).catch(e => console.warn('[push] APNs registration failed', e));
    });

    return () => {
      voipSub.remove();
      apnsSub.remove();
    };
  }, [mx]);
}
