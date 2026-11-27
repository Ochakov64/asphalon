import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useMatrixClient } from '../hooks/useMatrixClient';

type Step = 'phone' | 'code' | 'chats' | 'importing';

interface TelegramChat {
  id: number;
  name: string;
  type: string;
  message_count: number;
}

export default function TelegramImportScreen({ route }: any) {
  const { roomId } = route.params || {};
  const navigation = useNavigation();
  const mx = useMatrixClient();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [phoneCodeHash, setPhoneCodeHash] = useState('');
  const [chats, setChats] = useState<TelegramChat[]>([]);
  const [selectedChat, setSelectedChat] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ imported: 0, failed: 0, total: 0 });

  const SERVER = 'http://localhost:8000'; // Replace with actual server URL

  const handleRequestCode = async () => {
    if (!phone.trim()) {
      Alert.alert('Error', 'Please enter a phone number');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${SERVER}/telegram/request-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() }),
      });

      if (!res.ok) throw new Error('Failed to send code');

      const data = await res.json();
      setPhoneCodeHash(data.phone_code_hash);
      setStep('code');
    } catch (e) {
      Alert.alert('Error', String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!code.trim()) {
      Alert.alert('Error', 'Please enter the code');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${SERVER}/telegram/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phone.trim(),
          code: code.trim(),
          phone_code_hash: phoneCodeHash,
        }),
      });

      if (!res.ok) throw new Error('Invalid code');

      // Get chats
      const chatsRes = await fetch(`${SERVER}/telegram/chats?phone=${encodeURIComponent(phone)}`);
      const chatsData = await chatsRes.json();
      setChats(chatsData.chats || []);
      setStep('chats');
    } catch (e) {
      Alert.alert('Error', String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleImportChat = async () => {
    if (!selectedChat || !roomId) {
      Alert.alert('Error', 'Please select a chat');
      return;
    }

    if (!mx || !mx.getUserId()) {
      Alert.alert('Error', 'Not logged in');
      return;
    }

    setStep('importing');
    setLoading(true);

    try {
      const res = await fetch(`${SERVER}/telegram/import-to-matrix`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phone.trim(),
          chat_id: selectedChat,
          room_id: roomId,
          user_id: mx.getUserId(),
          limit: 1000, // Limit to prevent huge imports
        }),
      });

      if (!res.ok) throw new Error('Import failed');

      const data = await res.json();
      setProgress({
        imported: data.imported || 0,
        failed: data.failed || 0,
        total: data.total || 0,
      });

      Alert.alert('Success', `Imported ${data.imported} messages`);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', String(e));
      setStep('chats');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content}>
        {step === 'phone' && (
          <View style={styles.section}>
            <Text style={styles.title}>Import from Telegram</Text>
            <Text style={styles.subtitle}>Enter your phone number</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="+1 (555) 123-4567"
                value={phone}
                onChangeText={setPhone}
                editable={!loading}
                keyboardType="phone-pad"
              />
            </View>
            <TouchableOpacity style={styles.button} onPress={handleRequestCode} disabled={loading}>
              {loading ? <ActivityIndicator /> : <Text style={styles.buttonText}>Send Code</Text>}
            </TouchableOpacity>
          </View>
        )}

        {step === 'code' && (
          <View style={styles.section}>
            <Text style={styles.title}>Verify Code</Text>
            <Text style={styles.subtitle}>Enter the code sent to {phone}</Text>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Code</Text>
              <TextInput
                style={styles.input}
                placeholder="123456"
                value={code}
                onChangeText={setCode}
                editable={!loading}
                keyboardType="number-pad"
              />
            </View>
            <TouchableOpacity style={styles.button} onPress={handleVerifyCode} disabled={loading}>
              {loading ? <ActivityIndicator /> : <Text style={styles.buttonText}>Verify</Text>}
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
                  <Text style={styles.chatName}>{chat.name}</Text>
                  <Text style={styles.chatMeta}>{chat.message_count} messages • {chat.type}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[styles.button, !selectedChat && styles.buttonDisabled]}
              onPress={handleImportChat}
              disabled={!selectedChat || loading}
            >
              {loading ? <ActivityIndicator /> : <Text style={styles.buttonText}>Import Chat</Text>}
            </TouchableOpacity>
          </View>
        )}

        {step === 'importing' && (
          <View style={styles.section}>
            <Text style={styles.title}>Importing...</Text>
            <View style={styles.progressBox}>
              <Text style={styles.progressText}>Imported: {progress.imported}</Text>
              <Text style={styles.progressText}>Failed: {progress.failed}</Text>
              <Text style={styles.progressText}>Total: {progress.total}</Text>
            </View>
            <ActivityIndicator size="large" />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// TextInput component (placeholder - use actual TextInput from react-native)
import { TextInput } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 14,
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
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  chatMeta: {
    fontSize: 13,
    color: '#999',
  },
  progressBox: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  progressText: {
    fontSize: 14,
    marginBottom: 8,
  },
});
