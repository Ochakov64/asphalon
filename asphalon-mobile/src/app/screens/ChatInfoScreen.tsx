import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { colors } from '../whatsapp-ui/theme/colors';
import { RootStackParamList } from '../../App';

type ChatInfoRouteProp = RouteProp<RootStackParamList, 'ChatInfo'>;

type Member = {
  userId: string;
  displayName: string;
  isMe: boolean;
};

function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <View style={[styles.avatarCircle, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarLetter, { fontSize: size * 0.4 }]}>
        {name.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

function useMuteState(mx: ReturnType<typeof useMatrixClient>, roomId: string) {
  const [muted, setMuted] = useState(false);

  const readMuteState = useCallback(() => {
    if (!mx) return false;
    try {
      // getRoomPushRule returns the rule if set, null/undefined otherwise
      const rule = (mx as any).getRoomPushRule?.('global', roomId);
      if (rule) {
        return rule.enabled === true && rule.actions?.includes('dont_notify');
      }
      // Fallback: check pushRules account data
      const pushRules = (mx as any).pushRules;
      const roomRules: any[] = pushRules?.global?.room || [];
      const r = roomRules.find((x: any) => x.rule_id === roomId);
      return r?.enabled === true && r?.actions?.includes?.('dont_notify');
    } catch {
      return false;
    }
  }, [mx, roomId]);

  useEffect(() => {
    setMuted(readMuteState());
  }, [readMuteState]);

  const toggle = useCallback(async (value: boolean) => {
    if (!mx) return;
    setMuted(value);
    try {
      if (value) {
        await (mx as any).addPushRule('global', 'room', roomId, { actions: ['dont_notify'] });
      } else {
        await (mx as any).deletePushRule('global', 'room', roomId);
      }
    } catch {
      setMuted(!value);
    }
  }, [mx, roomId]);

  return { muted, toggle };
}

export default function ChatInfoScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const route = useRoute<ChatInfoRouteProp>();
  const { roomId, roomName, isGroup } = route.params;
  const mx = useMatrixClient();
  const { muted, toggle: toggleMute } = useMuteState(mx, roomId);

  const members = useMemo((): Member[] => {
    if (!mx) return [];
    const myUserId = mx.getUserId() || '';

    // Try SDK room first
    const room = mx.getRoom(roomId);
    if (room) {
      return room.getJoinedMembers().map(m => ({
        userId: m.userId,
        displayName: m.name || m.userId.split(':')[0].replace('@', ''),
        isMe: m.userId === myUserId,
      })).sort((a, b) => {
        if (a.isMe) return -1;
        if (b.isMe) return 1;
        return a.displayName.localeCompare(b.displayName);
      });
    }

    // Fall back to _syncData
    const syncData = (mx as any)._syncData;
    const roomData = syncData?.rooms?.join?.[roomId];
    if (!roomData) return [];

    const stateEvents = roomData?.state?.events || [];
    const seen = new Set<string>();
    const list: Member[] = [];

    stateEvents
      .filter((e: any) => e.type === 'm.room.member' && (e.content?.membership === 'join' || e.content?.membership === 'invite'))
      .forEach((e: any) => {
        if (!seen.has(e.state_key)) {
          seen.add(e.state_key);
          list.push({
            userId: e.state_key,
            displayName: e.content?.displayname || e.state_key.split(':')[0].replace('@', ''),
            isMe: e.state_key === myUserId,
          });
        }
      });

    return list.sort((a, b) => {
      if (a.isMe) return -1;
      if (b.isMe) return 1;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [mx, roomId]);

  const handleLeave = () => {
    Alert.alert('Leave Chat', `Leave "${roomName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            await mx?.leave(roomId);
            await mx?.forget(roomId);
            navigation.popToTop();
          } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to leave');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isGroup ? 'Group Info' : 'Contact Info'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Big avatar + name */}
        <View style={styles.hero}>
          <Avatar name={roomName} size={80} />
          <Text style={styles.heroName}>{roomName}</Text>
          <Text style={styles.heroSub}>
            {isGroup ? `${members.length} member${members.length !== 1 ? 's' : ''}` : members.find(m => !m.isMe)?.userId.split(':')[0] ?? ''}
          </Text>
        </View>

        {/* Members section */}
        {isGroup && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>MEMBERS</Text>
            {members.map(member => (
              <View key={member.userId} style={styles.memberRow}>
                <Avatar name={member.displayName} size={44} />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>
                    {member.displayName}{member.isMe ? ' (You)' : ''}
                  </Text>
                  <Text style={styles.memberId}>{member.userId.split(':')[0]}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* DM — show the other person */}
        {!isGroup && members.filter(m => !m.isMe).map(member => (
          <View key={member.userId} style={styles.section}>
            <Text style={styles.sectionLabel}>CONTACT</Text>
            <View style={styles.memberRow}>
              <Avatar name={member.displayName} size={44} />
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.displayName}</Text>
                <Text style={styles.memberId}>{member.userId.split(':')[0]}</Text>
              </View>
            </View>
          </View>
        ))}

        {/* Mute toggle */}
        <View style={styles.muteRow}>
          <View>
            <Text style={styles.muteLabel}>Mute Notifications</Text>
            <Text style={styles.muteSub}>No alerts for new messages</Text>
          </View>
          <Switch
            value={muted}
            onValueChange={toggleMute}
            trackColor={{ true: colors.green_1, false: colors.dark_border_1 }}
            thumbColor="#fff"
          />
        </View>

        {/* Import chat history */}
        <TouchableOpacity
          style={styles.importButton}
          onPress={() => navigation.navigate('ImportChat', { roomId })}
        >
          <Text style={styles.importText}>Import Chat History</Text>
          <Text style={styles.importSub}>From Telegram or WhatsApp</Text>
        </TouchableOpacity>

        {/* Leave */}
        <TouchableOpacity style={styles.leaveButton} onPress={handleLeave}>
          <Text style={styles.leaveText}>Leave {isGroup ? 'Group' : 'Chat'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark_bg_1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 8, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.dark_border_1,
  },
  backBtn: { width: 40, alignItems: 'center' },
  backText: { fontSize: 30, color: colors.dark_text_1, lineHeight: 32 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: colors.dark_text_1 },
  scroll: { paddingBottom: 40 },
  hero: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  heroName: { fontSize: 22, fontWeight: '700', color: colors.dark_text_1 },
  heroSub: { fontSize: 14, color: colors.dark_text_2 },
  avatarCircle: { backgroundColor: colors.green_1, justifyContent: 'center', alignItems: 'center' },
  avatarLetter: { color: '#fff', fontWeight: '700' },
  section: {
    marginTop: 8,
    borderTopWidth: 1, borderTopColor: colors.dark_border_1,
    paddingTop: 8,
  },
  sectionLabel: {
    fontSize: 11, fontWeight: '600', color: colors.dark_text_2,
    paddingHorizontal: 16, paddingBottom: 6, letterSpacing: 0.8,
  },
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10, gap: 12,
  },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 16, fontWeight: '500', color: colors.dark_text_1 },
  memberId: { fontSize: 13, color: colors.dark_text_2, marginTop: 1 },
  muteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.dark_bg_2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.dark_border_1,
  },
  muteLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.dark_text_1,
  },
  muteSub: {
    fontSize: 12,
    color: colors.dark_text_2,
    marginTop: 2,
  },
  importButton: {
    marginHorizontal: 16, marginTop: 12,
    paddingVertical: 14, borderRadius: 10,
    backgroundColor: colors.dark_bg_2,
    alignItems: 'center',
    borderWidth: 1, borderColor: colors.dark_border_1,
  },
  importText: { fontSize: 16, fontWeight: '600', color: colors.dark_text_1 },
  importSub: { fontSize: 12, color: colors.dark_text_2, marginTop: 2 },
  leaveButton: {
    marginHorizontal: 16, marginTop: 16,
    paddingVertical: 14, borderRadius: 10,
    backgroundColor: 'rgba(255,59,48,0.12)',
    alignItems: 'center',
  },
  leaveText: { fontSize: 16, fontWeight: '600', color: '#FF3B30' },
});
