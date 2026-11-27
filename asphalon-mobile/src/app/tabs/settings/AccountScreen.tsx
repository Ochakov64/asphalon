import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { colors } from '../../whatsapp-ui/theme/colors';

export default function AccountScreen() {
  const navigation = useNavigation();
  const mx = useMatrixClient();
  const userId = mx?.getUserId() ?? '';
  const username = userId.split(':')[0].substring(1) || '';

  const [displayName, setDisplayName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [phone, setPhone] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [changingAvatar, setChangingAvatar] = useState(false);

  useEffect(() => {
    // Load display name + avatar
    if (mx && userId) {
      mx.getProfileInfo(userId).then(p => {
        if (p.displayname) setDisplayName(p.displayname);
        if (p.avatar_url) {
          const token = (mx as any)?.getAccessToken?.();
          const uri = mx.mxcUrlToHttp(p.avatar_url, 200, 200, 'crop', false, false, true)
            ?? mx.mxcUrlToHttp(p.avatar_url, 200, 200, 'crop', false, false, false);
          if (uri) {
            setAvatarUri(token ? `${uri}?access_token=${encodeURIComponent(token)}` : uri);
          }
        }
      }).catch(() => {});
    }
    // Load phone
    const token = (mx as any)?.getAccessToken?.();
    if (!token) return;
    fetch('https://matrix.example.com/api/v1/account/phone', {
      headers: { Authorization: `Bearer ${token}` },
    }).then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.phone) setPhone(d.phone); })
      .catch(() => {});
  }, [mx, userId]);

  const handleSaveDisplayName = async () => {
    if (!nameInput.trim()) return;
    setSavingName(true);
    try {
      await mx?.setDisplayName(nameInput.trim());
      setDisplayName(nameInput.trim());
      setEditingName(false);
    } catch {
      Alert.alert('Error', 'Could not update display name.');
    } finally {
      setSavingName(false);
    }
  };

  const handleEditPhone = () => {
    Alert.prompt(
      'Phone Number',
      'International format, e.g. +391234567890. Leave blank to remove.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: async (value?: string) => {
            const newPhone = value?.trim() ?? '';
            const token = (mx as any)?.getAccessToken?.();
            try {
              await fetch('https://matrix.example.com/api/v1/account/phone', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ phone: newPhone }),
              });
              setPhone(newPhone);
            } catch {
              Alert.alert('Error', 'Could not update phone number.');
            }
          },
        },
      ],
      'plain-text',
      phone,
      'phone-pad'
    );
  };

  const handleChangeAvatar = async () => {
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
    if (result.didCancel || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (!asset.uri || !asset.type || !asset.fileName) return;
    setChangingAvatar(true);
    try {
      const blob = await fetch(asset.uri).then(r => r.blob());
      const contentUri = await mx?.uploadContent(blob, { name: asset.fileName, type: asset.type });
      if (contentUri) {
        await mx?.setAvatarUrl(contentUri.content_uri ?? contentUri as unknown as string);
        setAvatarUri(asset.uri);
      }
    } catch {
      Alert.alert('Error', 'Could not update profile photo.');
    } finally {
      setChangingAvatar(false);
    }
  };

  const getInitial = (name: string) => (name || 'U').charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Account</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={handleChangeAvatar} disabled={changingAvatar}>
            <View style={styles.avatar}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{getInitial(displayName || username)}</Text>
              )}
              {changingAvatar && (
                <View style={styles.avatarOverlay}>
                  <ActivityIndicator color="#fff" />
                </View>
              )}
            </View>
            <Text style={styles.changePhotoLabel}>Change Photo</Text>
          </TouchableOpacity>
        </View>

        {/* Display Name */}
        <Text style={styles.sectionLabel}>Display Name</Text>
        <View style={styles.fieldRow}>
          {editingName ? (
            <>
              <TextInput
                style={styles.nameInput}
                value={nameInput}
                onChangeText={setNameInput}
                autoFocus
                placeholder="Your name"
                placeholderTextColor={colors.dark_text_2}
                returnKeyType="done"
                onSubmitEditing={handleSaveDisplayName}
              />
              <TouchableOpacity
                style={[styles.fieldAction, savingName && styles.fieldActionBusy]}
                onPress={handleSaveDisplayName}
                disabled={savingName}
              >
                {savingName
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.fieldActionText}>Save</Text>}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.fieldAction, styles.fieldActionCancel]}
                onPress={() => setEditingName(false)}
              >
                <Text style={[styles.fieldActionText, { color: colors.dark_text_2 }]}>Cancel</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.fieldValue}>{displayName || username || 'Not set'}</Text>
              <TouchableOpacity
                style={styles.fieldAction}
                onPress={() => { setNameInput(displayName || username); setEditingName(true); }}
              >
                <Text style={styles.fieldActionText}>Edit</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Username */}
        <Text style={styles.sectionLabel}>Username</Text>
        <View style={styles.fieldRow}>
          <Text style={styles.fieldValue}>@{username}</Text>
          <Text style={styles.fieldNote}>Cannot be changed</Text>
        </View>

        {/* Phone */}
        <Text style={styles.sectionLabel}>Phone Number</Text>
        <TouchableOpacity style={styles.fieldRow} onPress={handleEditPhone}>
          <Text style={[styles.fieldValue, !phone && styles.fieldPlaceholder]}>
            {phone || 'Add phone number'}
          </Text>
          <Text style={styles.fieldActionText}>Edit</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark_bg_1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  back: { marginRight: 12 },
  backText: { fontSize: 16, color: colors.green_1 },
  title: { fontSize: 20, fontWeight: '700', color: colors.dark_text_1 },
  content: { padding: 16, paddingBottom: 48 },
  avatarSection: { alignItems: 'center', paddingVertical: 24 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.green_1,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 6, overflow: 'hidden',
  },
  avatarImage: { width: 80, height: 80, borderRadius: 40 },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 32, fontWeight: '600', color: '#fff' },
  changePhotoLabel: { fontSize: 13, color: colors.green_1, textAlign: 'center' },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.dark_text_2,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 20,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dark_bg_2,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  fieldValue: { flex: 1, fontSize: 16, color: colors.dark_text_1 },
  fieldPlaceholder: { color: colors.dark_text_2 },
  fieldNote: { fontSize: 13, color: colors.dark_text_2 },
  fieldAction: {
    backgroundColor: colors.green_1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    minWidth: 56,
    alignItems: 'center',
  },
  fieldActionBusy: { opacity: 0.7 },
  fieldActionCancel: { backgroundColor: colors.dark_bg_1 },
  fieldActionText: { fontSize: 13, fontWeight: '600', color: '#fff' },
  nameInput: {
    flex: 1, fontSize: 16, color: colors.dark_text_1,
    borderBottomWidth: 1, borderBottomColor: colors.green_1,
    paddingVertical: 2,
  },
});
