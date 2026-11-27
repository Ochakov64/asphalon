import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useConversations } from '../whatsapp-ui/adapters/hooks';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { colors } from '../whatsapp-ui/theme/colors';
import Search from '../whatsapp-ui/components/sidebar/Search';
import Conversations from '../whatsapp-ui/components/sidebar/Conversations';
import { RootStackParamList } from '../../App';
import NotificationStatusBanner from '../components/NotificationStatusBanner';

type ChatsTabProps = {
  allChats: string[];
};

export default function ChatsTab({ allChats }: ChatsTabProps) {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const mx = useMatrixClient();
  const rawConversations = useConversations(allChats);
  const [searchQuery, setSearchQuery] = useState('');

  const conversations = useMemo(() =>
    [...rawConversations].sort((a, b) => {
      const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return tb - ta;
    }),
  [rawConversations]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter((c) => c.name.toLowerCase().includes(q));
  }, [conversations, searchQuery]);

  const handleSearch = useCallback((query: string) => setSearchQuery(query), []);
  const handleClearSearch = useCallback(() => setSearchQuery(''), []);

  const startDirectMessage = useCallback(() => {
    Alert.prompt(
      'New Direct Message',
      'Enter username or phone number (e.g., john or +391234567890)',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start Chat',
          onPress: async (input: string | undefined) => {
            if (!input?.trim() || !mx) return;

            try {
              let userId = input.trim();

              // Phone number lookup
              if (/^\+\d{7,15}$/.test(userId)) {
                try {
                  const token = (mx as any).getAccessToken?.();
                  const res = await fetch(
                    `https://matrix.example.com/api/v1/lookup/phone/${encodeURIComponent(userId)}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                  );
                  if (res.ok) {
                    const data = await res.json();
                    userId = data.matrix_id;
                  } else {
                    Alert.alert('Not Found', 'No Asphalon user with that phone number.');
                    return;
                  }
                } catch {
                  Alert.alert('Error', 'Could not look up phone number.');
                  return;
                }
              } else {
                // Username normalisation
                if (!userId.startsWith('@')) userId = `@${userId}`;
                if (!userId.includes(':')) userId = `${userId}:matrix.example.com`;
              }

              // Verify user exists
              try {
                await mx.getProfileInfo(userId);
              } catch {
                Alert.alert('Error', 'User not found on this server.');
                return;
              }

              // Create DM room
              const { room_id } = await mx.createRoom({
                preset: 'trusted_private_chat' as any,
                invite: [userId],
                is_direct: true,
              });

              navigation.navigate('Chat', { roomId: room_id });
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to create chat');
            }
          },
        },
      ],
      'plain-text'
    );
  }, [mx]);

  const handleNewChat = useCallback(() => {
    Alert.alert(
      'New Conversation',
      'What would you like to start?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'New Group', onPress: () => navigation.navigate('NewGroup') },
        { text: 'Direct Message', onPress: startDirectMessage },
      ]
    );
  }, [navigation, startDirectMessage]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Chats</Text>
        <TouchableOpacity style={styles.newChatButton} onPress={handleNewChat}>
          <View style={{ width: 18, height: 18, justifyContent: 'center', alignItems: 'center' }}>
            <View style={{ position: 'absolute', width: 16, height: 2, backgroundColor: '#fff', borderRadius: 1 }} />
            <View style={{ position: 'absolute', width: 2, height: 16, backgroundColor: '#fff', borderRadius: 1 }} />
          </View>
        </TouchableOpacity>
      </View>

      {/* iOS notification permission banner — shown only when notifications
          are denied / banners are off in Settings */}
      <NotificationStatusBanner />

      {/* Search */}
      <Search
        searchLength={searchQuery.length}
        onSearch={handleSearch}
        onClear={handleClearSearch}
      />

      {/* Conversations list */}
      {conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No chats yet</Text>
          <Text style={styles.emptySubtitle}>Tap + to start a conversation</Text>
        </View>
      ) : (
        <Conversations
          conversations={filteredConversations}
          activeRoomId={undefined}
        />
      )}

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark_bg_1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  title: { fontSize: 28, fontWeight: '700', color: colors.dark_text_1 },
  newChatButton: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.green_1,
    justifyContent: 'center', alignItems: 'center',
  },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: colors.dark_text_1, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: colors.dark_text_2, textAlign: 'center' },
});
