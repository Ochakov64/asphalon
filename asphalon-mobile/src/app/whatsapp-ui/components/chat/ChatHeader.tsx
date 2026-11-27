import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActionSheetIOS,
  Platform,
} from 'react-native';
import Svg, { Path, Polyline, Rect } from 'react-native-svg';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ConversationDisplay } from '@asphalon/shared';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useCall } from '../../../hooks/useCall';
import { colors } from '../../theme/colors';
import { RootStackParamList } from '../../../../../App';

type ChatHeaderProps = {
  conversation: ConversationDisplay;
  roomId: string;
};

// ── 2D Icon Components ────────────────────────────────────────────────────────

const BackIcon = () => (
  <View style={{ width: 24, height: 24, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{
      width: 10, height: 10,
      borderLeftWidth: 2, borderBottomWidth: 2,
      borderColor: colors.dark_text_1,
      transform: [{ rotate: '45deg' }],
    }} />
  </View>
);

const VideoCallIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24"
    fill="none" stroke={colors.dark_svg_2} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Polyline points="23 7 16 12 23 17 23 7" />
    <Rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
  </Svg>
);

const PhoneCallIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24"
    fill="none" stroke={colors.dark_svg_2} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.64 3.4 2 2 0 0 1 3.62 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.13 6.13l.95-.95a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  </Svg>
);

const DotsMenuIcon = () => (
  <View style={{ width: 22, height: 22, justifyContent: 'center', alignItems: 'center', rowGap: 3 }}>
    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.dark_svg_2 }} />
    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.dark_svg_2 }} />
    <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.dark_svg_2 }} />
  </View>
);

// ── Component ─────────────────────────────────────────────────────────────────

export default function ChatHeader({ conversation, roomId }: ChatHeaderProps) {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const mx = useMatrixClient();
  const { startVoiceCall, startVideoCall, activeCall, endCall } = useCall();

  const handleVideoCall = useCallback(() => {
    if (activeCall) {
      Alert.alert('Active Call', 'End the current call before starting a new one.', [
        { text: 'End & Start New', style: 'destructive', onPress: () => { endCall(); startVideoCall(roomId); } },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    startVideoCall(roomId);
  }, [activeCall, endCall, startVideoCall, roomId]);

  const handleVoiceCall = useCallback(() => {
    if (activeCall) {
      Alert.alert('Active Call', 'End the current call before starting a new one.', [
        { text: 'End & Start New', style: 'destructive', onPress: () => { endCall(); startVoiceCall(roomId); } },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    startVoiceCall(roomId);
  }, [activeCall, endCall, startVoiceCall, roomId]);

  const handleLeaveChat = useCallback(() => {
    Alert.alert(
      'Leave Chat',
      `Are you sure you want to leave "${conversation.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!mx) return;
              await mx.leave(roomId);
              await mx.forget(roomId);
              navigation.goBack();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to leave chat');
            }
          },
        },
      ]
    );
  }, [conversation.name, mx, roomId, navigation]);

  const handleArchive = useCallback(() => {
    mx?.setRoomTag(roomId, 'm.lowpriority', {}).catch(() => {});
    Alert.alert('Archived', 'Chat archived.');
  }, [mx, roomId]);

  const handleBlockUser = useCallback(() => {
    Alert.alert('Block User', `Block ${conversation.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          // Find remote userId in DM
          const room = mx?.getRoom(roomId);
          const myId = mx?.getUserId();
          const otherMember = room?.getJoinedMembers().find(m => m.userId !== myId);
          if (!otherMember || !mx) return;
          const ignored = mx.getIgnoredUsers?.() || [];
          await mx.setIgnoredUsers([...ignored, otherMember.userId]);
        },
      },
    ]);
  }, [conversation.name, mx, roomId]);

  const handleMenu = useCallback(() => {
    const isDM = !conversation.isGroup;

    if (Platform.OS === 'ios') {
      const options = [
        'Cancel',
        'Info',
        'Import Chat History',
        'Archive Chat',
        ...(isDM ? ['Block User'] : []),
        'Leave Chat',
      ];
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: 0, destructiveButtonIndex: options.length - 1 },
        (idx) => {
          if (idx === 1) {
            navigation.navigate('ChatInfo', { roomId, roomName: conversation.name, isGroup: conversation.isGroup });
          } else if (idx === 2) {
            navigation.navigate('ImportChat', { roomId });
          } else if (idx === 3) {
            handleArchive();
          } else if (isDM && idx === 4) {
            handleBlockUser();
          } else if (idx === options.length - 1) {
            handleLeaveChat();
          }
        }
      );
    } else {
      Alert.alert('Chat Options', '', [
        { text: 'Info', onPress: () => navigation.navigate('ChatInfo', { roomId, roomName: conversation.name, isGroup: conversation.isGroup }) },
        { text: 'Import Chat History', onPress: () => navigation.navigate('ImportChat', { roomId }) },
        { text: 'Archive Chat', onPress: handleArchive },
        ...(isDM ? [{ text: 'Block User', onPress: handleBlockUser }] : []),
        { text: 'Leave Chat', style: 'destructive', onPress: handleLeaveChat },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }, [conversation, roomId, handleArchive, handleBlockUser, handleLeaveChat]);

  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <BackIcon />
      </TouchableOpacity>

      <View style={styles.avatar}>
        {conversation.picture ? (
          <Image source={{ uri: conversation.picture }} style={styles.avatarImage} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{conversation.name[0]?.toUpperCase()}</Text>
          </View>
        )}
      </View>

      <Text style={styles.headerTitle} numberOfLines={1}>{conversation.name}</Text>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={handleVideoCall}>
          <VideoCallIcon />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={handleVoiceCall}>
          <PhoneCallIcon />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={handleMenu}>
          <DotsMenuIcon />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor: colors.dark_bg_2,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_2,
  },
  backButton: {
    padding: 8,
    marginRight: 4,
  },
  avatar: {
    marginRight: 12,
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.green_1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: colors.dark_text_1,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
