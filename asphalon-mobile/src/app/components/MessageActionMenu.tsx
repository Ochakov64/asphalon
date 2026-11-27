import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
} from 'react-native';
import { colors } from '../whatsapp-ui/theme/colors';

interface Props {
  visible: boolean;
  isOwnMessage: boolean;
  onReact: () => void;
  onReply: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onClose: () => void;
}

export default function MessageActionMenu({
  visible,
  isOwnMessage,
  onReact,
  onReply,
  onEdit,
  onDelete,
  onClose,
}: Props) {
  const handleAction = (callback: () => void) => {
    callback();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity style={styles.overlay} onPress={onClose} activeOpacity={1}>
        <SafeAreaView style={styles.container}>
          <View style={styles.menuBox}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => handleAction(onReact)}
            >
              <Text style={styles.emoji}>😊</Text>
              <Text style={styles.label}>React</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => handleAction(onReply)}
            >
              <Text style={styles.emoji}>↩️</Text>
              <Text style={styles.label}>Reply</Text>
            </TouchableOpacity>

            {isOwnMessage && onEdit && (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleAction(onEdit)}
              >
                <Text style={styles.emoji}>✏️</Text>
                <Text style={styles.label}>Edit</Text>
              </TouchableOpacity>
            )}

            {isOwnMessage && onDelete && (
              <TouchableOpacity
                style={[styles.menuItem, styles.deleteItem]}
                onPress={() => handleAction(onDelete)}
              >
                <Text style={styles.emoji}>🗑️</Text>
                <Text style={[styles.label, styles.deleteLabel]}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
        </SafeAreaView>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  menuBox: {
    backgroundColor: colors.dark_bg_1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderTopWidth: 1,
    borderTopColor: colors.dark_border_1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  menuItem: {
    alignItems: 'center',
    gap: 8,
  },
  emoji: {
    fontSize: 28,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.dark_text_1,
  },
  deleteItem: {
    opacity: 0.7,
  },
  deleteLabel: {
    color: '#FF3B30',
  },
});
