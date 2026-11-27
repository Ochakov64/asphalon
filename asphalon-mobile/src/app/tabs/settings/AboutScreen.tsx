import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../../whatsapp-ui/theme/colors';

const VERSION = '1.0.0';


export default function AboutScreen() {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>About</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* App info */}
        <View style={styles.appInfo}>
          <Text style={styles.appName}>Asphalon</Text>
          <Text style={styles.appVersion}>Version {VERSION}</Text>
          <Text style={styles.appTagline}>Secure, AI-protected communications</Text>
        </View>

        <Text style={styles.sectionLabel}>Legal</Text>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => Linking.openURL('https://asphalon.com/privacy')}
        >
          <Text style={styles.linkLabel}>Privacy Policy</Text>
          <Text style={styles.linkChevron}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => Linking.openURL('https://asphalon.com/terms')}
        >
          <Text style={styles.linkLabel}>Terms of Service</Text>
          <Text style={styles.linkChevron}>›</Text>
        </TouchableOpacity>

        <Text style={styles.copyright}>© 2026 Asphalon. All rights reserved.</Text>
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
  appInfo: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  appName: { fontSize: 28, fontWeight: '700', color: colors.green_1, marginBottom: 6 },
  appVersion: { fontSize: 14, color: colors.dark_text_2, marginBottom: 8 },
  appTagline: { fontSize: 14, color: colors.dark_text_2, textAlign: 'center' },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.dark_text_2,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  linkLabel: { flex: 1, fontSize: 16, color: colors.dark_text_1 },
  linkChevron: { fontSize: 20, color: colors.dark_text_2 },
  copyright: {
    textAlign: 'center',
    color: colors.dark_text_2,
    fontSize: 12,
    marginTop: 40,
  },
});
