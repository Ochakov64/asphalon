import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList } from 'react-native';
import { useAtom } from 'jotai';
import { callHistoryAtom, CallRecord } from '../hooks/callAtoms';
import { colors } from '../whatsapp-ui/theme/colors';

function formatDuration(start: string, end?: string): string {
  if (!end) return '';
  const secs = Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 1000);
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}m ${rem}s`;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

const PhoneIcon = ({ color, size }: { color: string; size: number }) => (
  <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{
      width: size * 0.62, height: size * 0.62,
      borderRadius: size * 0.12, borderWidth: 2, borderColor: color,
      transform: [{ rotate: '135deg' }],
    }} />
  </View>
);

const VideoIcon = ({ color, size }: { color: string; size: number }) => (
  <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'center' }}>
    <View style={{
      width: size * 0.58, height: size * 0.5,
      borderRadius: 3, borderWidth: 2, borderColor: color,
    }} />
    <View style={{
      marginLeft: 2,
      borderTopWidth: size * 0.22, borderBottomWidth: size * 0.22,
      borderLeftWidth: size * 0.22,
      borderTopColor: 'transparent', borderBottomColor: 'transparent',
      borderLeftColor: color,
    }} />
  </View>
);

const ArrowIcon = ({ incoming, color }: { incoming: boolean; color: string }) => (
  <View style={{ width: 12, height: 12, justifyContent: 'center', alignItems: 'center', marginRight: 4 }}>
    <View style={{
      width: 6, height: 6,
      borderTopWidth: 1.5, borderRightWidth: 1.5, borderColor: color,
      transform: [{ rotate: incoming ? '135deg' : '-45deg' }],
    }} />
  </View>
);

function CallItem({ item }: { item: CallRecord }) {
  const isMissed = item.status === 'missed' || item.status === 'declined';
  const iconColor = isMissed ? '#FF4444' : colors.green_1;

  return (
    <View style={styles.callItem}>
      <View style={styles.callIcon}>
        {item.type === 'video'
          ? <VideoIcon color={iconColor} size={22} />
          : <PhoneIcon color={iconColor} size={22} />
        }
      </View>
      <View style={styles.callInfo}>
        <Text style={[styles.callName, isMissed && styles.missedText]}>{item.roomName}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
          <ArrowIcon incoming={item.direction === 'incoming'} color={isMissed ? '#FF4444' : colors.green_1} />
          <Text style={styles.callMeta}>
            {item.direction === 'incoming' ? 'Incoming' : 'Outgoing'} · {item.type === 'video' ? 'Video' : 'Voice'}
            {item.endedAt ? ` · ${formatDuration(item.startedAt, item.endedAt)}` : ''}
          </Text>
        </View>
      </View>
      <Text style={styles.callTime}>{formatTime(item.startedAt)}</Text>
    </View>
  );
}

export default function CallsTab() {
  const [callHistory] = useAtom(callHistoryAtom);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Calls</Text>
      </View>

      {callHistory.length === 0 ? (
        <View style={styles.emptyState}>
          <PhoneIcon color={colors.dark_text_2} size={48} />
          <Text style={[styles.emptyTitle, { marginTop: 16 }]}>No recent calls</Text>
          <Text style={styles.emptySubtitle}>Your call history will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={callHistory}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <CallItem item={item} />}
          contentContainerStyle={styles.list}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.dark_bg_1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.dark_text_1,
  },
  list: {
    paddingVertical: 8,
  },
  callItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  callIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.dark_bg_2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  callIconText: {
    fontSize: 22,
  },
  callInfo: {
    flex: 1,
  },
  callName: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.dark_text_1,
    marginBottom: 4,
  },
  callMeta: {
    fontSize: 13,
    color: colors.dark_text_2,
  },
  missedText: {
    color: '#FF4444',
  },
  directionText: {
    color: colors.green_1,
  },
  callTime: {
    fontSize: 12,
    color: colors.dark_text_2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.dark_text_1,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.dark_text_2,
    textAlign: 'center',
  },
});
