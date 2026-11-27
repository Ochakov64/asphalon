import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTelegramImport } from '../hooks/useTelegramImport';

type Step = 'phone' | 'code' | 'chats' | 'importing' | 'done';

interface TelegramChat {
  id: number;
  name: string;
  type: string;
  message_count: number;
}

interface Props {
  visible: boolean;
  roomId: string;
  onClose: () => void;
  serverUrl?: string;
}

const DEFAULT_SERVER_URL = 'https://telegram-import.asphalon.com';

export default function TelegramImportModal({ visible, roomId, onClose, serverUrl }: Props) {
  const { loading, error, requestCode, verifyCode, getChats, importChat } = useTelegramImport(
    serverUrl || DEFAULT_SERVER_URL
  );

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [phoneCodeHash, setPhoneCodeHash] = useState('');
  const [chats, setChats] = useState<TelegramChat[]>([]);
  const [selectedChat, setSelectedChat] = useState<number | null>(null);
  const [importResult, setImportResult] = useState<any>(null);

  const handleRequestCode = async () => {
    if (!phone.trim()) {
      Alert.alert('Error', 'Please enter a phone number');
      return;
    }

    // Preflight: check server reachability before attempting auth flow.
    // AbortSignal.timeout() is unavailable on Hermes; use a manual controller.
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    try {
      const health = await fetch(`${serverUrl || DEFAULT_SERVER_URL}/health`, {
        signal: ctrl.signal,
      });
      if (!health.ok) throw new Error('unhealthy');
    } catch {
      Alert.alert(
        'Service Unavailable',
        'The Telegram import service is temporarily offline. Please try again later.',
      );
      return;
    } finally {
      clearTimeout(timer);
    }

    try {
      const hash = await requestCode(phone.trim());
      setPhoneCodeHash(hash);
      setStep('code');
    } catch {
      Alert.alert('Error', error || 'Failed to send code');
    }
  };

  const handleVerifyCode = async () => {
    if (!code.trim()) {
      Alert.alert('Error', 'Please enter the code');
      return;
    }

    try {
      await verifyCode(phone.trim(), code.trim(), phoneCodeHash);
      const chatList = await getChats(phone.trim());
      setChats(chatList);
      setStep('chats');
    } catch {
      Alert.alert('Error', error || 'Failed to verify code');
    }
  };

  const handleImportChat = async () => {
    if (!selectedChat) {
      Alert.alert('Error', 'Please select a chat');
      return;
    }

    setStep('importing');

    try {
      const result = await importChat(phone.trim(), selectedChat, roomId);
      setImportResult(result);
      setStep('done');

      setTimeout(() => {
        onClose();
        Alert.alert('Success', `Imported ${result.imported} messages`);
      }, 1500);
    } catch {
      Alert.alert('Error', error || 'Import failed');
      setStep('chats');
    }
  };

  const resetModal = () => {
    setStep('phone');
    setPhone('');
    setCode('');
    setPhoneCodeHash('');
    setChats([]);
    setSelectedChat(null);
    setImportResult(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={resetModal}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Import from Telegram</Text>
          <View style={{ width: 30 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {step === 'phone' && (
            <View style={styles.section}>
              <Text style={styles.title}>Enter Phone Number</Text>
              <Text style={styles.subtitle}>We'll send you a code to verify your account</Text>

              <TextInput
                style={styles.input}
                placeholder="+1 (555) 123-4567"
                value={phone}
                onChangeText={setPhone}
                editable={!loading}
                keyboardType="phone-pad"
              />

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleRequestCode}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send Code</Text>}
              </TouchableOpacity>
            </View>
          )}

          {step === 'code' && (
            <View style={styles.section}>
              <Text style={styles.title}>Verify Code</Text>
              <Text style={styles.subtitle}>Enter the code sent to {phone}</Text>

              <TextInput
                style={styles.input}
                placeholder="123456"
                value={code}
                onChangeText={setCode}
                editable={!loading}
                keyboardType="number-pad"
              />

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleVerifyCode}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Verify</Text>}
              </TouchableOpacity>
            </View>
          )}

          {step === 'chats' && (
            <View style={styles.section}>
              <Text style={styles.title}>Select Chat</Text>
              <Text style={styles.subtitle}>Choose which chat to import</Text>

              <View style={styles.chatList}>
                {chats.map((chat) => (
                  <TouchableOpacity
                    key={chat.id}
                    style={[styles.chatItem, selectedChat === chat.id && styles.chatItemSelected]}
                    onPress={() => setSelectedChat(chat.id)}
                  >
                    <View style={styles.chatContent}>
                      <Text style={styles.chatName}>{chat.name}</Text>
                      <Text style={styles.chatMeta}>{chat.message_count} messages • {chat.type}</Text>
                    </View>
                    {selectedChat === chat.id && <Text style={styles.checkmark}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.button, (!selectedChat || loading) && styles.buttonDisabled]}
                onPress={handleImportChat}
                disabled={!selectedChat || loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Import Chat</Text>}
              </TouchableOpacity>
            </View>
          )}

          {step === 'importing' && (
            <View style={styles.section}>
              <Text style={styles.title}>Importing Messages...</Text>
              <View style={styles.progressBox}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.progressText}>Please wait while we import your chat history</Text>
              </View>
            </View>
          )}

          {step === 'done' && importResult && (
            <View style={styles.section}>
              <Text style={styles.title}>✓ Import Complete</Text>
              <View style={styles.resultBox}>
                <View style={styles.resultRow}>
                  <Text style={styles.resultLabel}>Imported:</Text>
                  <Text style={styles.resultValue}>{importResult.imported}</Text>
                </View>
                <View style={styles.resultRow}>
                  <Text style={styles.resultLabel}>Failed:</Text>
                  <Text style={[styles.resultValue, importResult.failed > 0 && styles.resultError]}>
                    {importResult.failed}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeText: {
    fontSize: 28,
    color: '#007AFF',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  chatList: {
    marginBottom: 20,
  },
  chatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  chatItemSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  chatContent: {
    flex: 1,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  chatMeta: {
    fontSize: 13,
    color: '#999',
  },
  checkmark: {
    fontSize: 20,
    color: '#007AFF',
    marginLeft: 12,
  },
  progressBox: {
    backgroundColor: '#f5f5f5',
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    marginTop: 16,
    textAlign: 'center',
  },
  resultBox: {
    backgroundColor: '#f5f5f5',
    padding: 20,
    borderRadius: 12,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  resultLabel: {
    fontSize: 14,
    color: '#666',
  },
  resultValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  resultError: {
    color: '#FF3B30',
  },
});
