import React, { useState } from 'react';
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
import { colors } from '../../whatsapp-ui/theme/colors';

export default function NotificationsScreen() {
  const navigation = useNavigation();
  const [messageNotifs, setMessageNotifs] = useState(true);
  const [groupNotifs, setGroupNotifs] = useState(true);
  const [callNotifs, setCallNotifs] = useState(true);
  const [sound, setSound] = useState(true);
  const [vibration, setVibration] = useState(true);
  const [preview, setPreview] = useState(true);

  const rows: { label: string; value: boolean; onChange: (v: boolean) => void }[] = [
    { label: 'Message notifications', value: messageNotifs, onChange: setMessageNotifs },
    { label: 'Group notifications', value: groupNotifs, onChange: setGroupNotifs },
    { label: 'Call notifications', value: callNotifs, onChange: setCallNotifs },
    { label: 'Notification sound', value: sound, onChange: setSound },
    { label: 'Vibration', value: vibration, onChange: setVibration },
    { label: 'Show message preview', value: preview, onChange: setPreview },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
      </View>

      <ScrollView>
        <View style={styles.section}>
          {rows.map((row) => (
            <View key={row.label} style={styles.row}>
              <Text style={styles.rowLabel}>{row.label}</Text>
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
  rowLabel: { fontSize: 16, color: colors.dark_text_1 },
});
