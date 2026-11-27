import React, { useState, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { colors } from '../whatsapp-ui/theme/colors';
import { RootStackParamList } from '../../App';

type Contact = { userId: string; displayName: string };

const HOMESERVER = 'https://matrix.example.com';

export default function NewGroupScreen() {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const mx = useMatrixClient();
  const [groupName, setGroupName] = useState('');
  const [selected, setSelected] = useState<Map<string, string>>(new Map()); // userId -> displayName
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Contact[]>([]);
  const [searching, setSearching] = useState(false);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Contacts from existing rooms (manual sync fallback)
  const existingContacts: Contact[] = useMemo(() => {
    if (!mx) return [];
    const list: Contact[] = [];
    const seen = new Set<string>();
    const myUserId = mx.getUserId();

    mx.getRooms().forEach((room) => {
      room.getJoinedMembers().forEach((member) => {
        if (member.userId !== myUserId && !seen.has(member.userId)) {
          seen.add(member.userId);
          list.push({ userId: member.userId, displayName: member.name || member.userId.split(':')[0].substring(1) });
        }
      });
    });

    if (list.length === 0) {
      const syncData = (mx as any)._syncData;
      const joinedRooms = syncData?.rooms?.join || {};
      Object.values(joinedRooms).forEach((roomData: any) => {
        const stateEvents = roomData?.state?.events || [];
        stateEvents
          .filter((e: any) => e.type === 'm.room.member' && e.content?.membership === 'join')
          .forEach((e: any) => {
            if (e.state_key !== myUserId && !seen.has(e.state_key)) {
              seen.add(e.state_key);
              list.push({
                userId: e.state_key,
                displayName: e.content?.displayname || e.state_key.split(':')[0].substring(1),
              });
            }
          });
      });
    }

    return list.sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [mx]);

  const handleSearch = useCallback((text: string) => {
    setSearch(text);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (!text.trim()) { setSearchResults([]); return; }
    searchTimeout.current = setTimeout(async () => {
      if (!mx) return;
      setSearching(true);
      try {
        const token = (mx as any).getAccessToken?.();
        const res = await fetch(`${HOMESERVER}/_matrix/client/v3/user_directory/search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ search_term: text.trim(), limit: 20 }),
        });
        if (res.ok) {
          const data = await res.json();
          const myUserId = mx.getUserId();
          const results: Contact[] = (data.results || [])
            .filter((u: any) => u.user_id !== myUserId)
            .map((u: any) => ({
              userId: u.user_id,
              displayName: u.display_name || u.user_id.split(':')[0].substring(1),
            }));
          setSearchResults(results);
        }
      } catch {
        // ignore search errors
      } finally {
        setSearching(false);
      }
    }, 400);
  }, [mx]);

  const displayList: Contact[] = search.trim()
    ? searchResults
    : existingContacts;

  const toggleContact = (userId: string, displayName: string) => {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(userId)) next.delete(userId);
      else next.set(userId, displayName);
      return next;
    });
  };

  const handleCreate = async () => {
    if (!groupName.trim()) { Alert.alert('Error', 'Please enter a group name'); return; }
    if (selected.size === 0) { Alert.alert('Error', 'Please select at least one person'); return; }

    setCreating(true);
    try {
      if (!mx) throw new Error('Not connected');
      const token = (mx as any).getAccessToken?.();
      const baseUrl = (mx as any).baseUrl || HOMESERVER;
      const inviteList = Array.from(selected.keys());

      let room_id: string;
      try {
        const res = await mx.createRoom({
          name: groupName.trim(),
          invite: inviteList,
          preset: 'private_chat' as any,
          is_direct: false,
        });
        room_id = res.room_id;
      } catch {
        const res = await fetch(`${baseUrl}/_matrix/client/v3/createRoom`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ name: groupName.trim(), invite: inviteList, preset: 'private_chat', is_direct: false }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to create group');
        }
        room_id = (await res.json()).room_id;
      }

      // Inject the new room into _syncData so ChatContainer can find it immediately
      const syncData = (mx as any)._syncData;
      if (syncData) {
        if (!syncData.rooms) syncData.rooms = {};
        if (!syncData.rooms.join) syncData.rooms.join = {};
        const myUserId = mx.getUserId() || '';
        syncData.rooms.join[room_id] = {
          state: {
            events: [
              { type: 'm.room.name', content: { name: groupName.trim() }, state_key: '' },
              { type: 'm.room.member', content: { membership: 'join', displayname: 'You' }, state_key: myUserId },
              ...inviteList.map(uid => ({
                type: 'm.room.member',
                content: { membership: 'invite', displayname: selected.get(uid) || uid.split(':')[0].substring(1) },
                state_key: uid,
              })),
            ],
          },
          timeline: { events: [] },
          unread_notifications: { notification_count: 0 },
        };
        if (!(mx as any)._roomNames) (mx as any)._roomNames = {};
        (mx as any)._roomNames[room_id] = groupName.trim();
        if (!(mx as any)._manualRooms) (mx as any)._manualRooms = [];
        (mx as any)._manualRooms.unshift(room_id);
      }

      navigation.replace('Chat', { roomId: room_id });
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create group');
      setCreating(false);
    }
  };

  const renderContact = ({ item }: { item: Contact }) => {
    const isSelected = selected.has(item.userId);
    return (
      <TouchableOpacity
        style={[styles.contactItem, isSelected && styles.contactItemSelected]}
        onPress={() => toggleContact(item.userId, item.displayName)}
      >
        <View style={[styles.avatar, isSelected && styles.avatarSelected]}>
          {isSelected
            ? <Text style={styles.checkmark}>✓</Text>
            : <Text style={styles.avatarText}>{item.displayName.charAt(0).toUpperCase()}</Text>}
        </View>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{item.displayName}</Text>
          <Text style={styles.contactId}>{item.userId.split(':')[0].replace(/^@/, '')}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>New Group</Text>
        <TouchableOpacity
          onPress={handleCreate}
          disabled={creating || !groupName.trim() || selected.size === 0}
          style={[styles.createButton, (creating || !groupName.trim() || selected.size === 0) && styles.createButtonDisabled]}
        >
          <Text style={styles.createButtonText}>{creating ? 'Creating...' : 'Create'}</Text>
        </TouchableOpacity>
      </View>

      {/* Group name input */}
      <View style={styles.nameSection}>
        <TextInput
          style={styles.nameInput}
          placeholder="Group name"
          placeholderTextColor={colors.dark_text_2}
          value={groupName}
          onChangeText={setGroupName}
          maxLength={100}
          autoFocus
        />
      </View>

      {/* Selected chips */}
      {selected.size > 0 && (
        <View style={styles.selectedBanner}>
          <Text style={styles.selectedText}>{selected.size} participant{selected.size !== 1 ? 's' : ''}: {Array.from(selected.values()).join(', ')}</Text>
        </View>
      )}

      {/* User search */}
      <View style={styles.searchSection}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search people by name or username..."
          placeholderTextColor={colors.dark_text_2}
          value={search}
          onChangeText={handleSearch}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {searching && <ActivityIndicator size="small" color={colors.green_1} style={styles.searchSpinner} />}
      </View>

      {/* List */}
      {displayList.length === 0 && !searching ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{search.trim() ? 'No results' : 'No contacts yet'}</Text>
          <Text style={styles.emptySubtitle}>{search.trim() ? 'Try a different name' : 'Search for people above'}</Text>
        </View>
      ) : (
        <FlatList
          data={displayList}
          keyExtractor={(item) => item.userId}
          renderItem={renderContact}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark_bg_1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.dark_border_1,
  },
  back: {},
  backText: { fontSize: 16, color: colors.green_1 },
  title: { fontSize: 18, fontWeight: '700', color: colors.dark_text_1 },
  createButton: { backgroundColor: colors.green_1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  createButtonDisabled: { opacity: 0.4 },
  createButtonText: { fontSize: 14, fontWeight: '600', color: '#fff' },
  nameSection: {
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.dark_border_1,
  },
  nameInput: {
    fontSize: 18, color: colors.dark_text_1,
    borderBottomWidth: 1, borderBottomColor: colors.green_1, paddingVertical: 8,
  },
  selectedBanner: { backgroundColor: colors.dark_bg_2, paddingHorizontal: 16, paddingVertical: 8 },
  selectedText: { fontSize: 13, color: colors.green_1, fontWeight: '500' },
  searchSection: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: colors.dark_border_1,
  },
  searchInput: {
    flex: 1, backgroundColor: colors.dark_bg_2, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: colors.dark_text_1,
  },
  searchSpinner: { marginLeft: 10 },
  list: { paddingVertical: 8 },
  contactItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  contactItemSelected: { backgroundColor: colors.dark_bg_2 },
  avatar: {
    width: 50, height: 50, borderRadius: 25, backgroundColor: colors.green_1,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  avatarSelected: { backgroundColor: colors.green_3 },
  avatarText: { fontSize: 20, fontWeight: '600', color: '#fff' },
  checkmark: { fontSize: 22, fontWeight: '700', color: '#fff' },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 16, fontWeight: '500', color: colors.dark_text_1, marginBottom: 2 },
  contactId: { fontSize: 14, color: colors.dark_text_2 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: colors.dark_text_1, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: colors.dark_text_2, textAlign: 'center' },
});
