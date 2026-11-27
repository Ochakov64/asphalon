import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

export default function WhatsappHome() {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.logo}>Asphalon</Text>
        <View style={styles.messageContainer}>
          <Text style={styles.title}>Asphalon Web</Text>
          <Text style={styles.subtitle}>
            Send and receive messages securely.{'\n'}
            Your conversations are end-to-end encrypted.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.dark_bg_4,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 60,
  },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 32,
  },
  logo: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.green_1,
    marginBottom: 8,
  },
  messageContainer: {
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: '200',
    color: colors.dark_text_4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.dark_text_3,
    textAlign: 'center',
    lineHeight: 20,
  },
});
