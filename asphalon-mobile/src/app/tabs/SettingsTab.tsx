import React, { ReactNode, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { useReferral } from '../hooks/useReferral';
import { usePremium } from '../hooks/usePremium';
import { colors } from '../whatsapp-ui/theme/colors';
import { RootStackParamList } from '../../App';

type SettingsNavProp = StackNavigationProp<RootStackParamList>;

// Small View-based icons for settings menu items
const BellIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={settingIconStyles.bellTop} />
    <View style={settingIconStyles.bellBody} />
    <View style={settingIconStyles.bellBase} />
  </View>
);

const LockIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={settingIconStyles.lockArc} />
    <View style={settingIconStyles.lockBody} />
  </View>
);

const StorageIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={settingIconStyles.cylinder}>
      <View style={settingIconStyles.cylinderTop} />
      <View style={settingIconStyles.cylinderMid} />
      <View style={settingIconStyles.cylinderBottom} />
    </View>
  </View>
);

const HelpIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={settingIconStyles.helpCircle}>
      <Text style={settingIconStyles.helpText}>?</Text>
    </View>
  </View>
);

const settingIconStyles = StyleSheet.create({
  container: { width: 28, height: 28, justifyContent: 'center', alignItems: 'center' },
  // Bell
  bellTop: { width: 6, height: 6, borderRadius: 3, borderWidth: 1.5, borderColor: colors.dark_text_2, marginBottom: -2 },
  bellBody: { width: 18, height: 12, borderTopLeftRadius: 9, borderTopRightRadius: 9, borderWidth: 1.5, borderBottomWidth: 0, borderColor: colors.dark_text_2 },
  bellBase: { width: 20, height: 2, backgroundColor: colors.dark_text_2, borderRadius: 1 },
  // Lock
  lockArc: { width: 14, height: 8, borderTopLeftRadius: 7, borderTopRightRadius: 7, borderWidth: 1.5, borderBottomWidth: 0, borderColor: colors.dark_text_2, marginBottom: -1 },
  lockBody: { width: 18, height: 13, borderRadius: 3, borderWidth: 1.5, borderColor: colors.dark_text_2 },
  // Storage (cylinder)
  cylinder: { alignItems: 'center' },
  cylinderTop: { width: 18, height: 6, borderRadius: 3, borderWidth: 1.5, borderColor: colors.dark_text_2 },
  cylinderMid: { width: 18, height: 8, borderLeftWidth: 1.5, borderRightWidth: 1.5, borderColor: colors.dark_text_2, marginVertical: -1 },
  cylinderBottom: { width: 18, height: 6, borderRadius: 3, borderWidth: 1.5, borderColor: colors.dark_text_2 },
  // Help
  helpCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.dark_text_2, justifyContent: 'center', alignItems: 'center' },
  helpText: { fontSize: 13, fontWeight: '700', color: colors.dark_text_2 },
});

const AccountIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: colors.dark_text_2 }} />
    <View style={{ width: 24, height: 10, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderWidth: 1.5, borderBottomWidth: 0, borderColor: colors.dark_text_2, marginTop: -2 }} />
  </View>
);

const AdminIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={{
      width: 20, height: 20,
      borderWidth: 1.5, borderColor: colors.dark_text_2,
      borderTopLeftRadius: 4, borderTopRightRadius: 4,
      borderBottomLeftRadius: 10, borderBottomRightRadius: 10,
      justifyContent: 'center', alignItems: 'center',
    }}>
      <Text style={{ fontSize: 10, fontWeight: '700', color: colors.dark_text_2 }}>A</Text>
    </View>
  </View>
);

const InfoIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.dark_text_2, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.dark_text_2 }}>i</Text>
    </View>
  </View>
);

const ThemesIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.dark_text_2, overflow: 'hidden' }}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ flex: 1, backgroundColor: '#3D2066' }} />
        <View style={{ flex: 1, backgroundColor: '#1A3A5C' }} />
      </View>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ flex: 1, backgroundColor: '#0D4F5C' }} />
        <View style={{ flex: 1, backgroundColor: '#3A3A3A' }} />
      </View>
    </View>
  </View>
);

const InviteIcon = () => (
  <View style={settingIconStyles.container}>
    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.green_1, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 13, color: colors.green_1 }}>+</Text>
    </View>
  </View>
);

const SETTING_ICONS: Record<string, ReactNode> = {
  Account: <AccountIcon />,
  Notifications: <BellIcon />,
  Privacy: <LockIcon />,
  'Storage and Data': <StorageIcon />,
  Help: <HelpIcon />,
  About: <InfoIcon />,
  'Admin Panel': <AdminIcon />,
  'Themes': <ThemesIcon />,
  'Invite Friends': <InviteIcon />,
};

export default function SettingsTab() {
  const { t } = useTranslation();
  const mx = useMatrixClient();
  const navigation = useNavigation<SettingsNavProp>();
  const { shareReferral } = useReferral();
  const { isPremium } = usePremium();
  const userId = mx?.getUserId();
  const username = userId?.split(':')[0].substring(1) || 'User';
  const [phone, setPhone] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const token = (mx as any)?.getAccessToken?.();
    if (!token || !userId) return;
    // Check admin status
    fetch(`https://matrix.example.com/_synapse/admin/v2/users/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.admin === true) setIsAdmin(true); })
      .catch(() => {});
    // Load phone
    fetch('https://matrix.example.com/api/v1/account/phone', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.phone) setPhone(d.phone); })
      .catch(() => {});
  }, [mx]);

  const handleEditPhone = () => {
    Alert.prompt(
      t('settings.phoneTitle'),
      t('settings.phoneHint'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.save'),
          onPress: async (value?: string) => {
            const newPhone = value?.trim() ?? '';
            const token = (mx as any)?.getAccessToken?.();
            try {
              await fetch('https://matrix.example.com/api/v1/account/phone', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ phone: newPhone }),
              });
              setPhone(newPhone);
            } catch {
              Alert.alert(t('common.error'), t('settings.phoneError'));
            }
          },
        },
      ],
      'plain-text',
      phone,
      'phone-pad'
    );
  };

  const handleLogout = () => {
    Alert.alert(t('common.logout'), t('settings.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.logout'),
        style: 'destructive',
        onPress: async () => {
          try {
            await mx?.logout();
            mx?.stopClient();
          } catch {
            // logout error — client already stopping
          }
          await AsyncStorage.removeItem('@asphalon/session').catch(() => {});
          navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        },
      },
    ]);
  };

  const getInitial = (name: string) => name.charAt(0).toUpperCase();

  const menuItems: { label: string; icon: string; screen: keyof RootStackParamList }[] = [
    { label: t('settings.notifications'), icon: 'Notifications', screen: 'Notifications' },
    { label: t('settings.privacy'), icon: 'Privacy', screen: 'Privacy' },
    { label: t('settings.storageData'), icon: 'Storage and Data', screen: 'Storage' },
    { label: t('settings.help'), icon: 'Help', screen: 'Help' },
    { label: t('settings.about'), icon: 'About', screen: 'About' },
    { label: t('settings.themes') || 'Themes', icon: 'Themes', screen: 'Themes' as keyof RootStackParamList },
    ...(isAdmin ? [{ label: t('settings.adminPanel'), icon: 'Admin Panel', screen: 'Admin' as keyof RootStackParamList }] : []),
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('settings.title')}</Text>
      </View>

      <ScrollView>
        {/* Profile section */}
        <TouchableOpacity style={styles.profileSection} onPress={() => navigation.navigate('Account')}>
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>{getInitial(username)}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{username}</Text>
            <Text style={styles.profileId}>{userId?.split(':')[0]?.replace(/^@/, '') || ''}</Text>
            <TouchableOpacity onPress={handleEditPhone}>
              <Text style={[styles.profileId, !phone && styles.profilePhonePlaceholder]}>
                {phone || t('settings.addPhone')}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>

        {/* Settings options */}
        <View style={styles.section}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.label}
              style={styles.settingItem}
              onPress={() => navigation.navigate(item.screen as any)}
            >
              <View style={styles.settingIconContainer}>
                {SETTING_ICONS[item.icon]}
              </View>
              <Text style={styles.settingText}>{item.label}</Text>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Invite friends */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.settingItem} onPress={shareReferral}>
            <View style={styles.settingIconContainer}>
              {SETTING_ICONS['Invite Friends']}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingText}>{t('settings.inviteFriends')}</Text>
              <Text style={{ fontSize: 12, color: colors.green_1, marginTop: 2 }}>{t('settings.inviteSubtitle')}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutText}>{t('common.logout')}</Text>
          </TouchableOpacity>
        </View>

        {/* Version */}
        <Text style={styles.version}>{t('settings.version')}</Text>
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
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 8,
    borderBottomColor: colors.dark_bg_2,
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.green_1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  profileAvatarText: {
    fontSize: 28,
    fontWeight: '600',
    color: '#fff',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.dark_text_1,
    marginBottom: 4,
  },
  profileId: {
    fontSize: 14,
    color: colors.dark_text_2,
  },
  profilePhonePlaceholder: {
    color: colors.dark_border_2,
    fontSize: 13,
  },
  section: {
    borderBottomWidth: 8,
    borderBottomColor: colors.dark_bg_2,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  settingIconContainer: {
    marginRight: 16,
    width: 30,
    alignItems: 'center',
  },
  settingText: {
    flex: 1,
    fontSize: 16,
    color: colors.dark_text_1,
  },
  chevron: {
    fontSize: 20,
    color: colors.dark_text_2,
  },
  logoutButton: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  logoutText: {
    fontSize: 16,
    color: '#FF4444',
  },
  version: {
    textAlign: 'center',
    color: colors.dark_text_2,
    fontSize: 12,
    marginTop: 20,
    marginBottom: 20,
  },
});
