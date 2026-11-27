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

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

interface Props {
  visible: boolean;
  onSelectReaction: (emoji: string) => void;
  onClose: () => void;
}

export default function ReactionsPickerModal({ visible, onSelectReaction, onClose }: Props) {
  const handleReaction = (emoji: string) => {
    onSelectReaction(emoji);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity style={styles.overlay} onPress={onClose} activeOpacity={1}>
        <SafeAreaView style={styles.container}>
          <View style={styles.pickerBox}>
            <Text style={styles.title}>Add reaction</Text>
            <View style={styles.reactions}>
              {QUICK_REACTIONS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  style={styles.reactionButton}
                  onPress={() => handleReaction(emoji)}
                >
                  <Text style={styles.emoji}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.hint}>Swipe for more emojis</Text>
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
  pickerBox: {
    backgroundColor: colors.dark_bg_1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderTopWidth: 1,
    borderTopColor: colors.dark_border_1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark_text_1,
    marginBottom: 16,
  },
  reactions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  reactionButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.dark_bg_2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 24,
  },
  hint: {
    fontSize: 12,
    color: colors.dark_text_2,
    textAlign: 'center',
  },
});
