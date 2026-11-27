import { useCallback, useEffect, useState } from 'react';
import { AppState, NativeModules, Platform } from 'react-native';

const voipBridge = NativeModules.VoIPBridge ?? null;

export type NotificationStatus = {
  status: 'notDetermined' | 'denied' | 'authorized' | 'provisional' | 'ephemeral' | 'unknown';
  alert: boolean;
  sound: boolean;
  badge: boolean;
  lockScreen: boolean;
  notificationCenter: boolean;
};

/**
 * Polls the iOS notification permission state on mount and on every foreground.
 * Returns the latest known state plus a one-shot "open Settings" helper. The
 * banner UI uses this to know whether to show the "Notifications disabled"
 * prompt — `alert === false` is the user-visible regression that explains why
 * pushes deliver sounds but no banners.
 */
export function useNotificationStatus(): {
  notif: NotificationStatus | null;
  openSettings: () => void;
  refresh: () => void;
} {
  const [notif, setNotif] = useState<NotificationStatus | null>(null);

  const refresh = useCallback(() => {
    if (Platform.OS !== 'ios' || !voipBridge?.getNotificationStatus) return;
    voipBridge.getNotificationStatus()
      .then((s: NotificationStatus) => setNotif(s))
      .catch(() => { /* native bridge missing — likely an old build */ });
  }, []);

  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const openSettings = useCallback(() => {
    voipBridge?.openAppSettings?.();
  }, []);

  return { notif, openSettings, refresh };
}

/** True when iOS will not show banner notifications, regardless of why. */
export function notifBannerBlocked(s: NotificationStatus | null): boolean {
  if (!s) return false; // unknown — don't show banner yet
  if (s.status === 'notDetermined') return true;
  if (s.status === 'denied') return true;
  if (!s.alert) return true; // user authorised but turned banners off in Settings
  return false;
}
