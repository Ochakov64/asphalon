import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import DocumentPicker from 'react-native-document-picker';
import RNFS from 'react-native-fs';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { colors } from '../whatsapp-ui/theme/colors';
import { RootStackParamList } from '../../App';
import TelegramImportModal from '../components/TelegramImportModal';

type ImportRouteProp = RouteProp<RootStackParamList, 'ImportChat'>;

type ParsedMessage = {
  sender: string;
  text: string;
  timestamp: Date;
};

// ── Telegram JSON parser ──────────────────────────────────────────────────────
function parseTelegramExport(json: any): ParsedMessage[] {
  const messages: ParsedMessage[] = [];
  const chatMessages = json.messages || [];
  for (const msg of chatMessages) {
    if (msg.type !== 'message') continue;
    let text = '';
    if (typeof msg.text === 'string') {
      text = msg.text;
    } else if (Array.isArray(msg.text)) {
      text = msg.text.map((part: any) =>
        typeof part === 'string' ? part : part?.text || ''
      ).join('');
    }
    if (!text.trim()) continue;
    messages.push({
      sender: msg.from || msg.from_id || 'Unknown',
      text,
      timestamp: new Date(msg.date || msg.date_unixtime * 1000),
    });
  }
  return messages;
}

// ── WhatsApp .txt parser ──────────────────────────────────────────────────────
function parseWhatsAppExport(content: string): ParsedMessage[] {
  const messages: ParsedMessage[] = [];
  // Common WhatsApp export formats:
  // [DD/MM/YYYY, HH:MM:SS] Sender: Message
  // DD/MM/YYYY, HH:MM - Sender: Message
  // MM/DD/YY, HH:MM AM/PM - Sender: Message
  const lineRegex = /^\[?(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)\]?\s*[-–]\s*(.+?):\s(.+)$/;

  const lines = content.split('\n');
  for (const line of lines) {
    const match = line.trim().match(lineRegex);
    if (!match) continue;
    const [, datePart, timePart, sender, text] = match;
    if (!text.trim()) continue;
    // Skip system messages
    if (sender.includes('added') || sender.includes('changed') || sender.includes('left')) continue;

    // Parse date — try multiple formats
    let timestamp: Date;
    try {
      timestamp = new Date(`${datePart} ${timePart}`);
      if (isNaN(timestamp.getTime())) {
        // Try DD/MM/YYYY format
        const parts = datePart.split(/[\/\-\.]/);
        if (parts.length === 3) {
          const [d, m, y] = parts;
          const year = y.length === 2 ? `20${y}` : y;
          timestamp = new Date(`${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}T${timePart}`);
        }
      }
      if (isNaN(timestamp.getTime())) timestamp = new Date();
    } catch {
      timestamp = new Date();
    }

    messages.push({ sender, text, timestamp });
  }
  return messages;
}

export default function ImportChatScreen() {
  const navigation = useNavigation();
  const route = useRoute<ImportRouteProp>();
  const { roomId } = route.params;
  const mx = useMatrixClient();
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [parsed, setParsed] = useState<ParsedMessage[] | null>(null);
  const [fileName, setFileName] = useState('');
  const [showTelegramModal, setShowTelegramModal] = useState(false);

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.json, DocumentPicker.types.plainText, DocumentPicker.types.allFiles],
      });
      if (!result.uri) return;

      const content = await RNFS.readFile(
        result.uri.replace('file://', ''),
        'utf8'
      );
      setFileName(result.name || 'export');

      let messages: ParsedMessage[];

      if (result.name?.endsWith('.json') || result.type?.includes('json')) {
        // Telegram JSON export
        const json = JSON.parse(content);
        messages = parseTelegramExport(json);
      } else {
        // WhatsApp text export
        messages = parseWhatsAppExport(content);
      }

      if (messages.length === 0) {
        Alert.alert('No messages found', 'Could not parse any messages from this file. Make sure it is a Telegram JSON export or WhatsApp text export.');
        return;
      }

      setParsed(messages);
    } catch (e: any) {
      if (!DocumentPicker.isCancel(e)) {
        Alert.alert('Error', e.message || 'Could not read file');
      }
    }
  };

  const handleImport = async () => {
    if (!mx || !parsed || parsed.length === 0) return;

    setImporting(true);
    setProgress({ current: 0, total: parsed.length });

    const token = (mx as any).getAccessToken?.();
    const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
    let imported = 0;
    let failed = 0;

    // Sort by timestamp ascending
    const sorted = [...parsed].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    for (const msg of sorted) {
      try {
        const txnId = `import-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const content = {
          msgtype: 'm.text',
          body: msg.text,
          'net.asphalon.imported': true,
          'net.asphalon.import_sender': msg.sender,
          'net.asphalon.import_timestamp': msg.timestamp.toISOString(),
        };

        // Format the message body to show original sender and time
        const timeStr = msg.timestamp.toLocaleString();
        content.body = `[${msg.sender}, ${timeStr}] ${msg.text}`;

        // Try SDK first, REST fallback
        try {
          await mx.sendMessage(roomId, content as any);
        } catch {
          const res = await fetch(
            `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${txnId}`,
            {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify(content),
            }
          );
          if (!res.ok) {
            failed++;
            continue;
          }
        }
        imported++;
        setProgress({ current: imported, total: sorted.length });

        // Small delay to avoid rate limiting
        if (imported % 10 === 0) {
          await new Promise(r => setTimeout(r, 200));
        }
      } catch {
        failed++;
      }
    }

    setImporting(false);
    Alert.alert(
      'Import Complete',
      `Imported ${imported} messages${failed > 0 ? `, ${failed} failed` : ''}.`,
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Import Chat History</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.description}>
          Import your chat history from Telegram or WhatsApp into this conversation.
        </Text>

        {/* Import method picker */}
        {!parsed && (
          <View style={styles.methodSection}>
            <Text style={styles.methodTitle}>Choose import method</Text>
            <TouchableOpacity
              style={styles.methodButton}
              onPress={() => setShowTelegramModal(true)}
            >
              <Text style={styles.methodIcon}>📱</Text>
              <View style={styles.methodContent}>
                <Text style={styles.methodName}>Connect to Telegram</Text>
                <Text style={styles.methodDesc}>Browse and import your chats live</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.methodButton}
              onPress={handlePickFile}
            >
              <Text style={styles.methodIcon}>📄</Text>
              <View style={styles.methodContent}>
                <Text style={styles.methodName}>Import from File</Text>
                <Text style={styles.methodDesc}>Upload exported JSON or TXT file</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {!parsed && !showTelegramModal && (
          <View style={styles.formatSection}>
            <Text style={styles.formatTitle}>About file imports:</Text>
            <Text style={styles.formatItem}>
              Telegram — Export as JSON from Telegram Desktop (Settings → Advanced → Export Data)
            </Text>
            <Text style={styles.formatItem}>
              WhatsApp — Export as .txt from WhatsApp (Chat → More → Export Chat → Without Media)
            </Text>
          </View>
        )}

        {!parsed ? (
          <TouchableOpacity style={styles.pickButton} onPress={handlePickFile}>
            <Text style={styles.pickButtonText}>Select Export File</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.previewSection}>
            <Text style={styles.previewTitle}>Ready to import</Text>
            <Text style={styles.previewFile}>{fileName}</Text>
            <Text style={styles.previewCount}>{parsed.length} messages found</Text>

            {/* Preview first 5 messages */}
            <View style={styles.previewList}>
              {parsed.slice(0, 5).map((msg, i) => (
                <View key={i} style={styles.previewMsg}>
                  <Text style={styles.previewSender}>{msg.sender}</Text>
                  <Text style={styles.previewText} numberOfLines={1}>{msg.text}</Text>
                </View>
              ))}
              {parsed.length > 5 && (
                <Text style={styles.previewMore}>...and {parsed.length - 5} more</Text>
              )}
            </View>

            {importing ? (
              <View style={styles.progressSection}>
                <ActivityIndicator color={colors.green_1} size="small" />
                <Text style={styles.progressText}>
                  Importing {progress.current} / {progress.total}...
                </Text>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => { setParsed(null); setFileName(''); }}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.importBtn} onPress={handleImport}>
                  <Text style={styles.importBtnText}>Import All</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Telegram import modal */}
      <TelegramImportModal
        visible={showTelegramModal}
        roomId={roomId}
        onClose={() => setShowTelegramModal(false)}
      />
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
  backBtn: { marginRight: 12 },
  backText: { fontSize: 16, color: colors.green_1 },
  title: { fontSize: 20, fontWeight: '700', color: colors.dark_text_1 },
  content: { padding: 20, paddingBottom: 48 },
  description: {
    fontSize: 15,
    color: colors.dark_text_2,
    lineHeight: 22,
    marginBottom: 24,
  },
  methodSection: {
    marginBottom: 24,
  },
  methodTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dark_text_1,
    marginBottom: 12,
  },
  methodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.dark_bg_2,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.dark_border_1,
  },
  methodIcon: {
    fontSize: 28,
  },
  methodContent: {
    flex: 1,
  },
  methodName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark_text_1,
  },
  methodDesc: {
    fontSize: 13,
    color: colors.dark_text_2,
    marginTop: 2,
  },
  formatSection: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  formatTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.dark_text_1,
    marginBottom: 10,
  },
  formatItem: {
    fontSize: 13,
    color: colors.dark_text_2,
    lineHeight: 20,
    marginBottom: 8,
  },
  pickButton: {
    backgroundColor: colors.green_1,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  pickButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  previewSection: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 12,
    padding: 16,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.dark_text_1,
    marginBottom: 4,
  },
  previewFile: {
    fontSize: 13,
    color: colors.dark_text_2,
    marginBottom: 2,
  },
  previewCount: {
    fontSize: 14,
    color: colors.green_1,
    fontWeight: '600',
    marginBottom: 16,
  },
  previewList: {
    borderTopWidth: 1,
    borderTopColor: colors.dark_border_1,
    paddingTop: 12,
    marginBottom: 16,
  },
  previewMsg: {
    marginBottom: 8,
  },
  previewSender: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.green_1,
  },
  previewText: {
    fontSize: 13,
    color: colors.dark_text_2,
  },
  previewMore: {
    fontSize: 12,
    color: colors.dark_text_2,
    fontStyle: 'italic',
    marginTop: 4,
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  progressText: {
    fontSize: 14,
    color: colors.dark_text_2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.dark_border_1,
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.dark_text_2,
  },
  importBtn: {
    flex: 1,
    backgroundColor: colors.green_1,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  importBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
