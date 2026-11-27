import React, { useState } from 'react';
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

const FAQ = [
  {
    q: 'How do I start a new chat?',
    a: 'Tap the pencil icon in the Chats tab to start a new direct message or group chat. You can search by username or phone number.',
  },
  {
    q: 'How do I make a call?',
    a: 'Open any chat and tap the phone icon (voice) or camera icon (video) in the top right corner.',
  },
  {
    q: 'How do I send photos and files?',
    a: 'Tap the + icon in the message bar to attach a photo from your library, take a new photo, or share a document.',
  },
  {
    q: 'Is my data private?',
    a: 'Messages are sent over HTTPS to the Matrix server your account is on.',
  },
];

export default function HelpScreen() {
  const navigation = useNavigation();
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Help</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>

        {FAQ.map((item, i) => (
          <TouchableOpacity
            key={i}
            style={styles.faqItem}
            onPress={() => setExpanded(expanded === i ? null : i)}
            activeOpacity={0.7}
          >
            <View style={styles.faqRow}>
              <Text style={styles.question}>{item.q}</Text>
              <Text style={styles.chevron}>{expanded === i ? '−' : '+'}</Text>
            </View>
            {expanded === i && (
              <Text style={styles.answer}>{item.a}</Text>
            )}
          </TouchableOpacity>
        ))}

        <Text style={[styles.sectionTitle, { marginTop: 32 }]}>Contact Support</Text>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => Linking.openURL('mailto:support@example.com')}
        >
          <Text style={styles.linkLabel}>Email</Text>
          <Text style={styles.linkValue}>support@example.com</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => Linking.openURL('https://asphalon.com')}
        >
          <Text style={styles.linkLabel}>Website</Text>
          <Text style={styles.linkValue}>asphalon.com</Text>
        </TouchableOpacity>

        <Text style={[styles.sectionTitle, { marginTop: 32 }]}>Legal</Text>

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

        <Text style={styles.version}>Asphalon v1.0.0</Text>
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
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.dark_text_2,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  faqItem: {
    marginBottom: 8,
    backgroundColor: colors.dark_bg_2,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  faqRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  question: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: colors.dark_text_1,
  },
  chevron: {
    fontSize: 20,
    color: colors.green_1,
    marginLeft: 8,
  },
  answer: {
    fontSize: 14,
    color: colors.dark_text_2,
    lineHeight: 20,
    marginTop: 10,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  linkLabel: {
    flex: 1,
    fontSize: 16,
    color: colors.dark_text_1,
  },
  linkValue: {
    fontSize: 14,
    color: colors.green_1,
  },
  linkChevron: {
    fontSize: 20,
    color: colors.dark_text_2,
  },
  version: {
    textAlign: 'center',
    color: colors.dark_text_2,
    fontSize: 12,
    marginTop: 40,
  },
});
