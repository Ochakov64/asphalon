import React, { useState, useCallback } from 'react';
import {
  TouchableOpacity, Text, StyleSheet, Alert, Platform,
  View, TextInput, Modal, KeyboardAvoidingView,
} from 'react-native';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { colors } from '../../theme/colors';

type AttachmentPickerProps = {
  roomId: string;
};

export default function AttachmentPicker({ roomId }: AttachmentPickerProps) {
  const mx = useMatrixClient();
  const [modalVisible, setModalVisible] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [sending, setSending] = useState(false);

  const sendImageUrl = useCallback(
    async (url: string) => {
      if (!mx || !url.trim()) return;
      setSending(true);
      try {
        await mx.sendMessage(roomId, {
          msgtype: 'm.image',
          url: url.trim(),
          body: url.trim().split('/').pop() || 'image',
          info: { mimetype: 'image/jpeg' },
        } as any);
        setModalVisible(false);
        setUrlInput('');
      } catch (error: any) {
        Alert.alert('Error', error.message || 'Failed to send image');
      } finally {
        setSending(false);
      }
    },
    [mx, roomId]
  );

  const handlePress = useCallback(() => {
    if (Platform.OS === 'ios') {
      Alert.prompt(
        'Send Image',
        'Paste an image URL',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Send',
            onPress: (url: string | undefined) => {
              if (url?.trim()) sendImageUrl(url);
            },
          },
        ],
        'plain-text',
        '',
        'url'
      );
    } else {
      setUrlInput('');
      setModalVisible(true);
    }
  }, [sendImageUrl]);

  return (
    <>
      <TouchableOpacity style={styles.button} onPress={handlePress}>
        <Text style={styles.icon}>📎</Text>
      </TouchableOpacity>

      {/* Android URL input modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView style={styles.overlay} behavior="padding">
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Send Image</Text>
            <Text style={styles.sheetSubtitle}>Paste an image URL below</Text>
            <TextInput
              style={styles.input}
              placeholder="https://example.com/image.jpg"
              placeholderTextColor={colors.dark_text_2}
              value={urlInput}
              onChangeText={setUrlInput}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              autoFocus
            />
            <View style={styles.sheetButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => { setModalVisible(false); setUrlInput(''); }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sendBtn, (!urlInput.trim() || sending) && styles.sendBtnDisabled]}
                disabled={!urlInput.trim() || sending}
                onPress={() => sendImageUrl(urlInput)}
              >
                <Text style={styles.sendText}>{sending ? 'Sending…' : 'Send'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.dark_hover_1,
    justifyContent: 'center', alignItems: 'center',
  },
  icon: { fontSize: 20 },
  overlay: {
    flex: 1, justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: colors.dark_bg_2,
    borderTopLeftRadius: 16, borderTopRightRadius: 16,
    padding: 20,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.dark_text_1, marginBottom: 4 },
  sheetSubtitle: { fontSize: 13, color: colors.dark_text_2, marginBottom: 16 },
  input: {
    backgroundColor: colors.dark_hover_1,
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: colors.dark_text_1, marginBottom: 16,
  },
  sheetButtons: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10,
    backgroundColor: colors.dark_hover_1, alignItems: 'center',
  },
  cancelText: { fontSize: 15, color: colors.dark_text_1, fontWeight: '500' },
  sendBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 10,
    backgroundColor: colors.green_1, alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendText: { fontSize: 15, color: '#fff', fontWeight: '600' },
});
