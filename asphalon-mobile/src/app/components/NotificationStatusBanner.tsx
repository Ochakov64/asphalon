import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Svg, Path } from 'react-native-svg';
import { useNotificationStatus, notifBannerBlocked } from '../hooks/useNotificationStatus';

/**
 * Red banner that appears above the chat list when iOS won't deliver
 * notification banners (permission denied, never asked, or alert toggle off
 * in Settings). Tap = open this app's notification settings page.
 *
 * Renders nothing on Android or when notifications are fully working.
 */
export default function NotificationStatusBanner() {
  const { notif, openSettings } = useNotificationStatus();
  if (Platform.OS !== 'ios' || !notifBannerBlocked(notif)) return null;

  const reason =
    notif?.status === 'notDetermined' ? 'Tap to enable notifications.' :
    notif?.status === 'denied'        ? 'Notifications are off. Tap to fix.' :
    'Banners are off in Settings. Tap to enable.';

  return (
    <TouchableOpacity style={styles.row} onPress={openSettings} activeOpacity={0.8}>
      <View style={styles.iconWrap}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="white">
          <Path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6V11c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
        </Svg>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>You're missing notifications</Text>
        <Text style={styles.subtitle}>{reason}</Text>
      </View>
      <Text style={styles.cta}>{'›'}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#B91C1C',
    paddingHorizontal: 14, paddingVertical: 10, gap: 12,
  },
  iconWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center', alignItems: 'center',
  },
  title: { color: 'white', fontSize: 14, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.9)', fontSize: 12, marginTop: 2 },
  cta: { color: 'white', fontSize: 22, fontWeight: '300', marginLeft: 4 },
});
