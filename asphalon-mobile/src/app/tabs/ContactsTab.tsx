import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Platform,
  Linking,
  Alert,
  ActionSheetIOS,
  ActivityIndicator,
  PermissionsAndroid,
  ScrollView,
} from 'react-native';
import Contacts from 'react-native-contacts';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { useCall } from '../hooks/useCall';
import { colors } from '../whatsapp-ui/theme/colors';
import { RootStackParamList } from '../../App';

type ContactsNavProp = StackNavigationProp<RootStackParamList>;

type AppleContact = { name: string; phone: string; matrixId?: string };
type MatrixContact = { userId: string; displayName: string };

const ContactsEmptyIcon = ({ size, color }: { size: number; color: string }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
    <View style={{ position: 'absolute', left: size * 0.05, bottom: 0, alignItems: 'center' }}>
      <View style={{ width: size * 0.36, height: size * 0.36, borderRadius: size * 0.18, borderWidth: 2, borderColor: color }} />
      <View style={{ width: size * 0.6, height: size * 0.3, borderTopLeftRadius: size * 0.3, borderTopRightRadius: size * 0.3, borderWidth: 2, borderBottomWidth: 0, borderColor: color }} />
    </View>
    <View style={{ position: 'absolute', right: size * 0.05, bottom: 0, alignItems: 'center' }}>
      <View style={{ width: size * 0.36, height: size * 0.36, borderRadius: size * 0.18, borderWidth: 2, borderColor: color }} />
      <View style={{ width: size * 0.6, height: size * 0.3, borderTopLeftRadius: size * 0.3, borderTopRightRadius: size * 0.3, borderWidth: 2, borderBottomWidth: 0, borderColor: color }} />
    </View>
  </View>
);

export default function ContactsTab() {
  const mx = useMatrixClient();
  const navigation = useNavigation<ContactsNavProp>();
  const { startVoiceCall, startVideoCall } = useCall();
  const [appleContacts, setAppleContacts] = useState<AppleContact[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'done'>('idle');

  const getMatrixContacts = (): MatrixContact[] => {
    const contacts: MatrixContact[] = [];
    const seenUsers = new Set<string>();
    const myUserId = mx?.getUserId();
    mx?.getRooms().forEach((room) => {
      room.getJoinedMembers().forEach((member) => {
        if (member.userId !== myUserId && !seenUsers.has(member.userId)) {
          seenUsers.add(member.userId);
          contacts.push({
            userId: member.userId,
            displayName: member.name || member.userId.split(':')[0].substring(1),
          });
        }
      });
    });
    return contacts.sort((a, b) => a.displayName.localeCompare(b.displayName));
  };

  const matrixContacts = getMatrixContacts();

  const handleSync = async () => {
    setSyncStatus('syncing');
    try {
      let authorized = false;
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_CONTACTS
        );
        authorized = granted === 'granted';
      } else {
        const permission = await Contacts.requestPermission();
        authorized = permission === 'authorized';
      }

      if (!authorized) {
        Alert.alert('Permission Required', 'Please allow access to contacts in Settings.');
        setSyncStatus('idle');
        return;
      }

      const all = await Contacts.getAll();
      const token = (mx as any)?.getAccessToken?.();

      const withPhones = all.filter(c => c.phoneNumbers?.length > 0);
      const results: AppleContact[] = await Promise.all(
        withPhones.map(async (c) => {
          const phone = c.phoneNumbers[0].number.replace(/[^\d+]/g, '').replace(/^(?!\+)/, '+');
          const name =
            c.displayName ||
            `${c.givenName || ''} ${c.familyName || ''}`.trim() ||
            phone;
          try {
            const res = await fetch(
              `https://matrix.example.com/api/v1/lookup/phone/${encodeURIComponent(phone)}`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
            const matrixId = res.ok ? (await res.json()).matrix_id : undefined;
            return { name, phone, matrixId };
          } catch {
            return { name, phone };
          }
        })
      );

      setAppleContacts(results.sort((a, b) => a.name.localeCompare(b.name)));
      setSyncStatus('done');
    } catch {
      Alert.alert('Error', 'Could not sync contacts.');
      setSyncStatus('idle');
    }
  };

  const [messagingId, setMessagingId] = useState<string | null>(null);

  const handleMessage = async (matrixId: string) => {
    setMessagingId(matrixId);
    try {
      const existingRoom = mx?.getRooms().find((r) => {
        const members = r.getJoinedMembers();
        return members.length === 2 && members.some((m) => m.userId === matrixId);
      });

      if (existingRoom) {
        navigation.navigate('Chat', { roomId: existingRoom.roomId });
        return;
      }

      const room = await (mx as any).createRoom({
        preset: 'trusted_private_chat',
        invite: [matrixId],
        is_direct: true,
      });
      navigation.navigate('Chat', { roomId: room.room_id });
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not start conversation.');
    } finally {
      setMessagingId(null);
    }
  };

  const handleInvite = async (phone: string) => {
    const body = encodeURIComponent('Hey, I use Asphalon for secure calls. Join me: https://asphalon.com');
    const smsUrl = `sms:${phone}?body=${body}`;
    const canOpen = await Linking.canOpenURL(smsUrl);
    if (!canOpen) {
      Alert.alert('Cannot Send SMS', 'The Messages app is not available on this device.');
      return;
    }
    Linking.openURL(smsUrl);
  };

  const handleContactPress = useCallback((contact: MatrixContact) => {
    const existingRoom = mx?.getRooms().find(r => {
      const members = r.getJoinedMembers();
      return members.length === 2 && members.some(m => m.userId === contact.userId);
    });

    const goToChat = async () => {
      if (existingRoom) { navigation.navigate('Chat', { roomId: existingRoom.roomId }); return; }
      await handleMessage(contact.userId);
    };
    const voiceCall = () => { if (existingRoom) startVoiceCall(existingRoom.roomId); };
    const videoCall = () => { if (existingRoom) startVideoCall(existingRoom.roomId); };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Go to Chat', 'Voice Call', 'Video Call', 'Cancel'], cancelButtonIndex: 3 },
        (idx) => {
          if (idx === 0) goToChat();
          else if (idx === 1) voiceCall();
          else if (idx === 2) videoCall();
        }
      );
    } else {
      Alert.alert(contact.displayName, undefined, [
        { text: 'Go to Chat', onPress: goToChat },
        { text: 'Voice Call', onPress: voiceCall },
        { text: 'Video Call', onPress: videoCall },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }, [mx, navigation, handleMessage, startVoiceCall, startVideoCall]);

  const getInitial = (name: string) => name.charAt(0).toUpperCase();

  const onAsphalon = appleContacts.filter((c) => c.matrixId);
  const notOnAsphalon = appleContacts.filter((c) => !c.matrixId);

  const renderMatrixContact = ({ item }: { item: MatrixContact }) => (
    <TouchableOpacity onPress={() => handleContactPress(item)} activeOpacity={0.7}>
      <View style={styles.contactItem}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitial(item.displayName)}</Text>
        </View>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{item.displayName}</Text>
          <Text style={styles.contactId}>{item.userId.split(':')[0].replace(/^@/, '')}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderApphalonContact = (item: AppleContact) => (
    <View key={item.phone} style={styles.contactItem}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{getInitial(item.name)}</Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.name}</Text>
        <Text style={styles.contactId}>{item.phone}</Text>
      </View>
      <TouchableOpacity
        style={[styles.actionButton, messagingId === item.matrixId ? styles.buttonBusy : null]}
        onPress={() => handleMessage(item.matrixId!)}
        disabled={!!messagingId}
      >
        {messagingId === item.matrixId
          ? <ActivityIndicator size="small" color="#fff" />
          : <Text style={styles.actionButtonText}>Message</Text>}
      </TouchableOpacity>
    </View>
  );

  const renderNonAsphalon = (item: AppleContact) => (
    <View key={item.phone} style={[styles.contactItem, styles.contactItemDimmed]}>
      <View style={[styles.avatar, styles.avatarDimmed]}>
        <Text style={styles.avatarText}>{getInitial(item.name)}</Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={[styles.contactName, styles.textDimmed]}>{item.name}</Text>
        <Text style={styles.contactId}>{item.phone}</Text>
      </View>
      <TouchableOpacity
        style={[styles.actionButton, styles.inviteButton]}
        onPress={() => handleInvite(item.phone)}
      >
        <Text style={[styles.actionButtonText, styles.inviteButtonText]}>Invite</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Contacts</Text>
        {syncStatus !== 'syncing' && (
          <TouchableOpacity onPress={handleSync} style={styles.syncButton}>
            <Text style={styles.syncButtonText}>
              {syncStatus === 'done' ? 'Refresh' : 'Sync'}
            </Text>
          </TouchableOpacity>
        )}
        {syncStatus === 'syncing' && (
          <ActivityIndicator size="small" color={colors.green_1} />
        )}
      </View>

      <ScrollView>
        {/* Matrix contacts (from existing DMs) */}
        {matrixContacts.length > 0 && (
          <View>
            <Text style={styles.sectionHeader}>On Asphalon</Text>
            {matrixContacts.map((item) => (
              <View key={item.userId}>
                {renderMatrixContact({ item })}
              </View>
            ))}
          </View>
        )}

        {/* Synced contacts — on Asphalon */}
        {syncStatus === 'done' && onAsphalon.length > 0 && (
          <View>
            <Text style={styles.sectionHeader}>From Your Contacts</Text>
            {onAsphalon.map(renderApphalonContact)}
          </View>
        )}

        {/* Synced contacts — not on Asphalon */}
        {syncStatus === 'done' && notOnAsphalon.length > 0 && (
          <View>
            <Text style={styles.sectionHeader}>Invite to Asphalon</Text>
            {notOnAsphalon.map(renderNonAsphalon)}
          </View>
        )}

        {/* Empty state */}
        {matrixContacts.length === 0 && syncStatus !== 'done' && (
          <View style={styles.emptyState}>
            <ContactsEmptyIcon size={64} color={colors.dark_text_2} />
            <Text style={[styles.emptyTitle, { marginTop: 16 }]}>No contacts yet</Text>
            <Text style={styles.emptySubtitle}>
              Start a conversation to add contacts, or sync with your phone contacts below
            </Text>
          </View>
        )}

        {/* Sync CTA at bottom if not yet synced */}
        {syncStatus === 'idle' && (
          <TouchableOpacity style={styles.syncCta} onPress={handleSync}>
            <Text style={styles.syncCtaText}>Sync with Phone Contacts</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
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
  syncButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: colors.dark_bg_2,
  },
  syncButtonText: {
    fontSize: 14,
    color: colors.green_1,
    fontWeight: '600',
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.dark_text_2,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  contactItemDimmed: {
    opacity: 0.6,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.green_1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarDimmed: {
    backgroundColor: colors.dark_border_1,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.dark_text_1,
    marginBottom: 2,
  },
  textDimmed: {
    color: colors.dark_text_2,
  },
  contactId: {
    fontSize: 14,
    color: colors.dark_text_2,
  },
  actionButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: colors.green_1,
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  inviteButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.dark_border_2,
  },
  inviteButtonText: {
    color: colors.dark_text_2,
  },
  buttonBusy: {
    opacity: 0.7,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 80,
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
    lineHeight: 20,
  },
  syncCta: {
    margin: 24,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: colors.dark_bg_2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.dark_border_1,
  },
  syncCtaText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.green_1,
  },
});
