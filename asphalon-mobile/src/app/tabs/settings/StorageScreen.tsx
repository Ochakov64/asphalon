import React, { useState, useEffect } from 'react';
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
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { colors } from '../../whatsapp-ui/theme/colors';

export default function StorageScreen() {
  const navigation = useNavigation();
  const mx = useMatrixClient();
  const [roomCount, setRoomCount] = useState(0);

  useEffect(() => {
    if (mx) {
      setRoomCount(mx.getRooms().length);
    }
  }, [mx]);

  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will clear locally cached messages. Your messages will reload from the server.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            // Clear any locally cached sync data
            if (mx) {
              (mx as any)._syncData = null;
              (mx as any)._manualRooms = null;
            }
            Alert.alert('Done', 'Cache cleared successfully.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Storage and Data</Text>
      </View>

      <ScrollView>
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Rooms loaded</Text>
            <Text style={styles.rowValue}>{roomCount}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Media auto-download</Text>
            <Text style={styles.rowValue}>Wi-Fi only</Text>
          </View>
        </View>

        <View style={styles.section}>
          <TouchableOpacity style={styles.dangerRow} onPress={handleClearCache}>
            <Text style={styles.dangerText}>Clear Message Cache</Text>
          </TouchableOpacity>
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
  section: { borderBottomWidth: 8, borderBottomColor: colors.dark_bg_2, marginTop: 0 },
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
  rowValue: { fontSize: 16, color: colors.dark_text_2 },
  dangerRow: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  dangerText: { fontSize: 16, color: '#FF4444' },
});
