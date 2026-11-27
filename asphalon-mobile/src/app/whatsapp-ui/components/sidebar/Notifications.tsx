import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

export default function Notifications() {
  const [hasPermission, setHasPermission] = useState(false);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    // Check if notifications are available and enabled
    // This is a simplified check - in production you'd use react-native-permissions
    setShowBanner(!hasPermission);
  }, [hasPermission]);

  if (!showBanner) return null;

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>
        Enable notifications to receive messages
      </Text>
      <TouchableOpacity
        style={styles.dismissButton}
        onPress={() => setShowBanner(false)}
      >
        <Text style={styles.dismissIcon}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.dark_bg_2,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_2,
  },
  text: {
    flex: 1,
    fontSize: 13,
    color: colors.dark_text_2,
  },
  dismissButton: {
    padding: 4,
  },
  dismissIcon: {
    fontSize: 16,
    color: colors.dark_text_2,
  },
});
