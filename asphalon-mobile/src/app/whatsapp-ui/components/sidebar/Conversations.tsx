import React from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  Image,
  Text,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { ConversationDisplay, dateHandler } from '@asphalon/shared';
import { colors } from '../../theme/colors';

type ConversationsProps = {
  conversations: ConversationDisplay[];
  activeRoomId?: string;
};

type NavigationProp = StackNavigationProp<any>;

export default function Conversations({
  conversations,
  activeRoomId,
}: ConversationsProps) {
  const navigation = useNavigation<NavigationProp>();

  const handleRoomClick = (roomId: string) => {
    navigation.navigate('Chat', { roomId });
  };

  const renderConversation = ({ item }: { item: ConversationDisplay }) => {
    const isActive = activeRoomId === item._id;

    return (
      <TouchableOpacity
        style={[styles.conversation, isActive && styles.active]}
        onPress={() => handleRoomClick(item._id)}
        activeOpacity={0.7}
      >
        <View style={styles.avatarWrapper}>
          {item.picture ? (
            <Image source={{ uri: item.picture }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.placeholderAvatar]}>
              <Text style={styles.placeholderText}>
                {item.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.content}>
          {/* Top row: name + timestamp */}
          <View style={styles.topRow}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            {item.latestMessage && (
              <Text style={[styles.time, item.unread > 0 && styles.timeUnread]}>
                {dateHandler(item.latestMessage.createdAt)}
              </Text>
            )}
          </View>

          {/* Bottom row: preview + unread badge */}
          <View style={styles.bottomRow}>
            <Text style={styles.preview} numberOfLines={1}>
              {item.latestMessage?.message || ''}
            </Text>
            {item.unread > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {item.unread > 99 ? '99+' : String(item.unread)}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      data={conversations}
      renderItem={renderConversation}
      keyExtractor={(item) => item._id}
      scrollEnabled={true}
    />
  );
}

const styles = StyleSheet.create({
  conversation: {
    flexDirection: 'row',
    height: 72,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: colors.dark_bg_1,
  },
  active: {
    backgroundColor: colors.dark_hover_1,
  },
  avatarWrapper: {
    marginRight: 12,
  },
  avatar: {
    width: 49,
    height: 49,
    borderRadius: 25,
    backgroundColor: colors.dark_bg_2,
  },
  placeholderAvatar: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.green_1,
  },
  placeholderText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.dark_text_1,
  },
  content: {
    flex: 1,
    height: 72,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark_text_1,
  },
  time: {
    fontSize: 12,
    color: colors.dark_text_2,
    marginLeft: 6,
  },
  timeUnread: {
    color: colors.green_1,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  preview: {
    flex: 1,
    fontSize: 13,
    color: colors.dark_text_2,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.green_1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginLeft: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
});
