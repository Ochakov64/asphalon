import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Switch,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../../whatsapp-ui/theme/colors';

const READ_RECEIPTS_KEY = '@asphalon/read_receipts';

export default function PrivacyScreen() {
  const navigation = useNavigation();
  const [readReceipts, setReadReceipts] = useState(true);
  const [typingIndicators, setTypingIndicators] = useState(true);
  const [presenceStatus, setPresenceStatus] = useState(true);
  const [encryptionEnabled, setEncryptionEnabled] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(READ_RECEIPTS_KEY).then(v => {
      if (v !== null) setReadReceipts(v === 'true');
    }).catch(() => {});
  }, []);

  const handleReadReceiptsChange = (v: boolean) => {
    setReadReceipts(v);
    AsyncStorage.setItem(READ_RECEIPTS_KEY, String(v)).catch(() => {});
  };

  const rows: { label: string; description: string; value: boolean; onChange: (v: boolean) => void }[] = [
    {
      label: 'Read receipts',
      description: 'Let others know when you\'ve read their messages',
      value: readReceipts,
      onChange: handleReadReceiptsChange,
    },
    {
      label: 'Typing indicators',
      description: 'Show when you are typing a message',
      value: typingIndicators,
      onChange: setTypingIndicators,
    },
    {
      label: 'Online status',
      description: 'Show when you were last online',
      value: presenceStatus,
      onChange: setPresenceStatus,
    },
    {
      label: 'End-to-end encryption',
      description: 'Encrypt messages in new rooms',
      value: encryptionEnabled,
      onChange: setEncryptionEnabled,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Privacy</Text>
      </View>

      <ScrollView>
        <View style={styles.section}>
          {rows.map((row) => (
            <View key={row.label} style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{row.label}</Text>
                <Text style={styles.rowDesc}>{row.description}</Text>
              </View>
              <Switch
                value={row.value}
                onValueChange={row.onChange}
                trackColor={{ false: colors.dark_border_1, true: colors.green_1 }}
                thumbColor={colors.dark_text_1}
              />
            </View>
          ))}
        </View>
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
  section: { borderBottomWidth: 8, borderBottomColor: colors.dark_bg_2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  rowText: { flex: 1, marginRight: 16 },
  rowLabel: { fontSize: 16, color: colors.dark_text_1, marginBottom: 2 },
  rowDesc: { fontSize: 13, color: colors.dark_text_2 },
});
