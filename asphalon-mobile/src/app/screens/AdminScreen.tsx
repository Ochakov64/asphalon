import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { colors } from '../whatsapp-ui/theme/colors';

const HOMESERVER = 'https://matrix.example.com';

type SynapseUser = {
  name: string;
  displayname?: string;
  deactivated: boolean;
  admin: boolean;
  creation_ts: number;
  last_seen_ts?: number;
};

function formatDate(ts: number) {
  if (!ts) return '—';
  return new Date(ts * 1000).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function formatDateTime(ts: number) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function AdminScreen() {
  const navigation = useNavigation();
  const mx = useMatrixClient();
  const token = (mx as any)?.getAccessToken?.() ?? '';


  // Users tab state
  const [users, setUsers] = useState<SynapseUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<SynapseUser | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async (query = '') => {
    setLoading(true);
    try {
      const url = query
        ? `${HOMESERVER}/_synapse/admin/v2/users?name=${encodeURIComponent(query)}&limit=100&guests=false`
        : `${HOMESERVER}/_synapse/admin/v2/users?limit=100&guests=false`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        Alert.alert('Access Denied', err.error || 'You do not have admin access.');
        navigation.goBack();
        return;
      }
      const data = await res.json();
      setUsers(data.users ?? []);
    } catch {
      Alert.alert('Error', 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [token, navigation]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearch = (text: string) => {
    setSearch(text);
    if (text.length === 0 || text.length > 2) fetchUsers(text);
  };

  const adminAction = async (action: () => Promise<Response>, successMsg: string) => {
    setActionLoading(true);
    try {
      const res = await action();
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        Alert.alert('Error', err.error || 'Action failed.');
        return;
      }
      Alert.alert('Done', successMsg);
      setSelected(null);
      await fetchUsers(search);
    } catch {
      Alert.alert('Error', 'Action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBan = (user: SynapseUser) => {
    Alert.alert('Ban User', `Deactivate @${user.name.split(':')[0].substring(1)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Ban', style: 'destructive',
        onPress: () => adminAction(
          () => fetch(`${HOMESERVER}/_synapse/admin/v1/deactivate/${encodeURIComponent(user.name)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ erase: false }),
          }),
          'User has been banned.'
        ),
      },
    ]);
  };

  const handleUnban = (user: SynapseUser) => {
    adminAction(
      () => fetch(`${HOMESERVER}/_synapse/admin/v2/users/${encodeURIComponent(user.name)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ deactivated: false }),
      }),
      'User has been reactivated.'
    );
  };

  const handleToggleAdmin = (user: SynapseUser) => {
    const newAdmin = !user.admin;
    Alert.alert(
      newAdmin ? 'Make Admin' : 'Remove Admin',
      `${newAdmin ? 'Grant' : 'Revoke'} admin for ${user.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => adminAction(
            () => fetch(`${HOMESERVER}/_synapse/admin/v2/users/${encodeURIComponent(user.name)}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ admin: newAdmin }),
            }),
            newAdmin ? 'Admin granted.' : 'Admin removed.'
          ),
        },
      ]
    );
  };

  const renderUser = ({ item }: { item: SynapseUser }) => {
    const shortName = item.name.split(':')[0].substring(1);
    const statusColor = item.deactivated ? '#EF4444' : colors.green_1;
    return (
      <TouchableOpacity style={styles.userRow} onPress={() => setSelected(item)}>
        <View style={[styles.userAvatar, { backgroundColor: item.deactivated ? colors.dark_border_1 : colors.green_1 }]}>
          <Text style={styles.userAvatarText}>{shortName.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName} numberOfLines={1}>
            {item.displayname || shortName}
            {item.admin ? <Text style={styles.adminBadge}> ADMIN</Text> : null}
          </Text>
          <Text style={styles.userId} numberOfLines={1}>@{shortName}</Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: statusColor + '22', borderColor: statusColor }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {item.deactivated ? 'Banned' : 'Active'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Admin Panel</Text>
      </View>

      <>
          <View style={styles.searchBar}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              placeholderTextColor={colors.dark_text_2}
              value={search}
              onChangeText={handleSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.green_1} size="large" />
            </View>
          ) : (
            <FlatList
              data={users}
              keyExtractor={u => u.name}
              renderItem={renderUser}
              contentContainerStyle={users.length === 0 ? styles.center : undefined}
              ListEmptyComponent={<Text style={styles.empty}>No users found.</Text>}
            />
          )}
      </>

      {/* User detail modal */}
      <Modal visible={!!selected} animationType="slide" transparent onRequestClose={() => setSelected(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {selected && (
              <ScrollView>
                <View style={styles.modalHeader}>
                  <View style={[styles.modalAvatar, { backgroundColor: selected.deactivated ? colors.dark_border_1 : colors.green_1 }]}>
                    <Text style={styles.modalAvatarText}>
                      {(selected.name.split(':')[0].substring(1)).charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.modalName}>{selected.displayname || selected.name.split(':')[0].substring(1)}</Text>
                  <Text style={styles.modalUserId}>{selected.name}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Registered</Text>
                  <Text style={styles.detailValue}>{formatDate(selected.creation_ts)}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Last seen</Text>
                  <Text style={styles.detailValue}>{selected.last_seen_ts ? formatDateTime(selected.last_seen_ts) : '—'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <Text style={[styles.detailValue, { color: selected.deactivated ? '#EF4444' : colors.green_1 }]}>
                    {selected.deactivated ? 'Banned' : 'Active'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Admin</Text>
                  <Text style={styles.detailValue}>{selected.admin ? 'Yes' : 'No'}</Text>
                </View>

                <View style={styles.modalActions}>
                  {selected.deactivated ? (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.unbanBtn]}
                      onPress={() => handleUnban(selected)}
                      disabled={actionLoading}
                    >
                      {actionLoading
                        ? <ActivityIndicator size="small" color="#fff" />
                        : <Text style={styles.actionBtnText}>Unban User</Text>}
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.banBtn]}
                      onPress={() => handleBan(selected)}
                      disabled={actionLoading}
                    >
                      {actionLoading
                        ? <ActivityIndicator size="small" color="#fff" />
                        : <Text style={styles.actionBtnText}>Ban User</Text>}
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.adminBtn]}
                    onPress={() => handleToggleAdmin(selected)}
                    disabled={actionLoading}
                  >
                    <Text style={styles.actionBtnText}>
                      {selected.admin ? 'Remove Admin' : 'Make Admin'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={[styles.actionBtn, styles.cancelBtn]} onPress={() => setSelected(null)}>
                    <Text style={[styles.actionBtnText, { color: colors.dark_text_2 }]}>Close</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark_bg_1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.dark_border_1,
  },
  back: { marginRight: 12 },
  backText: { fontSize: 16, color: colors.green_1 },
  title: { fontSize: 20, fontWeight: '700', color: colors.dark_text_1 },
  searchBar: { padding: 12 },
  searchInput: {
    backgroundColor: colors.dark_bg_2, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 16, color: colors.dark_text_1,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { fontSize: 16, color: colors.dark_text_2 },
  userRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.dark_border_1,
  },
  userAvatar: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  userAvatarText: { fontSize: 18, fontWeight: '600', color: '#fff' },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: '500', color: colors.dark_text_1 },
  adminBadge: { fontSize: 10, fontWeight: '700', color: colors.green_1 },
  userId: { fontSize: 13, color: colors.dark_text_2, marginTop: 2 },
  statusPill: {
    paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: 10, borderWidth: 1,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.dark_bg_1,
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingBottom: 40, maxHeight: '85%',
  },
  modalHeader: { alignItems: 'center', padding: 24 },
  modalAvatar: {
    width: 64, height: 64, borderRadius: 32,
    justifyContent: 'center', alignItems: 'center', marginBottom: 10,
  },
  modalAvatarText: { fontSize: 26, fontWeight: '600', color: '#fff' },
  modalName: { fontSize: 20, fontWeight: '700', color: colors.dark_text_1, marginBottom: 4 },
  modalUserId: { fontSize: 13, color: colors.dark_text_2 },
  detailRow: {
    flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.dark_border_1,
  },
  detailLabel: { flex: 1, fontSize: 15, color: colors.dark_text_2 },
  detailValue: { fontSize: 15, color: colors.dark_text_1 },
  modalActions: { padding: 20, gap: 10 },
  actionBtn: {
    paddingVertical: 14, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  banBtn: { backgroundColor: '#EF4444' },
  unbanBtn: { backgroundColor: colors.green_1 },
  adminBtn: { backgroundColor: colors.dark_bg_2, borderWidth: 1, borderColor: colors.dark_border_2 },
  cancelBtn: { backgroundColor: 'transparent' },
  actionBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
});
