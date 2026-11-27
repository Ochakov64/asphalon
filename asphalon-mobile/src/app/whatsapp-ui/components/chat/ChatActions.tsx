import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActionSheetIOS,
  Alert,
  PermissionsAndroid,
  Linking,
  NativeModules,
} from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';
import Geolocation from '@react-native-community/geolocation';
import AudioRecorderPlayer, {
  AVEncoderAudioQualityIOSType,
  AVEncodingOption,
} from 'react-native-audio-recorder-player';
import RNFS from 'react-native-fs';
import Svg, { Path } from 'react-native-svg';
import { useSendMessage, useSendTyping, emitLocalMessage } from '../../adapters/hooks';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { usePremium } from '../../../hooks/usePremium';
import PaywallModal from '../../../components/PaywallModal';
import { colors } from '../../theme/colors';
import { useMessageReply } from '../../../hooks/useMessageReplies';
import { useMessageEditing } from '../../../hooks/useMessageEditing';
import { MessageDisplay } from '@asphalon/shared';

const FREE_FILE_LIMIT = 50 * 1024 * 1024;   // 50 MB
const PREMIUM_FILE_LIMIT = 2 * 1024 * 1024 * 1024; // 2 GB

type ChatActionsProps = {
  roomId: string;
  replyTo?: MessageDisplay | null;
  onClearReply?: () => void;
  editingMessage?: MessageDisplay | null;
  onClearEdit?: () => void;
};

let audioRecorderPlayer = new AudioRecorderPlayer();

// ── Icon components ──────────────────────────────────────────────────────────

const PlusIcon = () => (
  <View style={{ width: 20, height: 20, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{ position: 'absolute', width: 16, height: 2, backgroundColor: '#fff', borderRadius: 1 }} />
    <View style={{ position: 'absolute', width: 2, height: 16, backgroundColor: '#fff', borderRadius: 1 }} />
  </View>
);

const CameraIcon = ({ color }: { color: string }) => (
  <View style={{ width: 24, height: 24, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{
      width: 20, height: 14, borderRadius: 3,
      borderWidth: 1.5, borderColor: color,
      justifyContent: 'center', alignItems: 'center',
    }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, borderWidth: 1.5, borderColor: color }} />
    </View>
    <View style={{
      position: 'absolute', top: 3, left: 6,
      width: 5, height: 3, borderTopLeftRadius: 2, borderTopRightRadius: 2,
      borderWidth: 1.5, borderBottomWidth: 0, borderColor: color,
    }} />
  </View>
);

const MicIcon = ({ color }: { color: string }) => (
  <View style={{ width: 24, height: 24, justifyContent: 'center', alignItems: 'center' }}>
    <View style={{
      width: 8, height: 13, borderRadius: 4,
      borderWidth: 1.5, borderColor: color,
      marginBottom: -2,
    }} />
    <View style={{
      width: 14, height: 7,
      borderBottomLeftRadius: 7, borderBottomRightRadius: 7,
      borderWidth: 1.5, borderTopWidth: 0, borderColor: color,
    }} />
    <View style={{ width: 1.5, height: 3, backgroundColor: color, borderRadius: 1 }} />
  </View>
);

const SendIcon = () => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="white">
    <Path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </Svg>
);

const RecordingDot = () => (
  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#FF4444' }} />
);

// ── Main component ────────────────────────────────────────────────────────────

export default function ChatActions({ roomId, replyTo, onClearReply, editingMessage, onClearEdit }: ChatActionsProps) {
  const [message, setMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState('0:00');
  const recordingDurationMsRef = useRef<number>(0);
  const [sending, setSending] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState<string | undefined>(undefined);

  const sendMessage = useSendMessage();
  const sendTyping = useSendTyping();
  const mx = useMatrixClient();
  const { isPremium } = usePremium();
  const { replyToMessage } = useMessageReply(roomId);
  const { editMessage } = useMessageEditing(roomId);
  const textRef = useRef<TextInput>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Pre-fill input when entering edit mode
  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.message || '');
      setTimeout(() => textRef.current?.focus(), 100);
    }
  }, [editingMessage?.message]);

  const hasText = message.trim().length > 0;

  // Cleanup audio recorder on unmount
  useEffect(() => {
    return () => {
      audioRecorderPlayer.stopRecorder().catch(() => {});
    };
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!message.trim()) return;
    try {
      if (editingMessage) {
        await editMessage(message, editingMessage._id);
        onClearEdit?.();
      } else if (replyTo) {
        if (replyTo._id.startsWith('local-')) {
          Alert.alert('Not yet sent', 'Wait for the message to send before replying.');
          return;
        }
        await replyToMessage(
          message,
          replyTo._id,
          replyTo.message || '',
          replyTo.sender._id,
        );
        onClearReply?.();
      } else {
        await sendMessage(roomId, message);
      }
    } catch (e: any) {
      Alert.alert('Send Failed', e.message || 'Could not send message');
      return;
    }
    setMessage('');
    textRef.current?.focus();
  }, [message, roomId, sendMessage, replyTo, onClearReply, editingMessage, onClearEdit, replyToMessage, editMessage]);

  const handleChange = useCallback((text: string) => {
    setMessage(text);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    sendTyping(roomId, true);
    typingTimeout.current = setTimeout(() => sendTyping(roomId, false), 1000);
  }, [roomId, sendTyping]);

  // ── Matrix upload helper ─────────────────────────────────────────────────

  const uploadAndSend = useCallback(async (
    uri: string,
    name: string,
    mimeType: string,
    msgtype: 'm.image' | 'm.audio' | 'm.file' | 'm.video',
    durationMs?: number,
  ) => {
    if (!mx) return;
    setSending(true);
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      if (!blob || blob.size === 0) {
        setSending(false);
        Alert.alert('Recording too short', 'Please hold the button longer to record.');
        return;
      }
      const limit = isPremium ? PREMIUM_FILE_LIMIT : FREE_FILE_LIMIT;
      if (blob.size > limit) {
        setSending(false);
        if (!isPremium) {
          setPaywallFeature('File transfers over 50 MB');
        } else {
          Alert.alert('File Too Large', 'Maximum file size is 2 GB.');
        }
        return;
      }
      const token = (mx as any).getAccessToken?.();
      const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
      const uploadRes = await fetch(
        `${baseUrl}/_matrix/media/v3/upload?filename=${encodeURIComponent(name)}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': mimeType,
          },
          body: blob,
        }
      ).then(r => r.json());
      const contentUri = uploadRes?.content_uri;
      if (!contentUri) throw new Error('Upload returned no content_uri');
      const msgContent = {
        msgtype,
        url: contentUri,
        body: name,
        info: {
          mimetype: mimeType,
          size: blob.size,
          ...(msgtype === 'm.audio' && durationMs ? { duration: Math.round(durationMs) } : {}),
        },
      };
      // Build optimistic message for instant display
      const fileType =
        msgtype === 'm.image' ? 'IMAGE' :
        msgtype === 'm.video' ? 'VIDEO' :
        msgtype === 'm.audio' ? 'AUDIO' : 'FILE';
      const uploadTxnId = String(Date.now());
      const optimisticMsg = {
        _id: `local-${uploadTxnId}`,
        message: msgtype === 'm.audio' ? '🎤 Voice message' : name,
        sender: {
          _id: mx.getUserId() || '',
          name: mx.getUserId()?.split(':')[0]?.replace('@', '') || '',
          picture: '',
        },
        conversation: roomId,
        files: [{
          file: { url: contentUri, type: mimeType, name, size: blob.size, duration: durationMs },
          type: fileType,
        }],
        createdAt: new Date().toISOString(),
        _txnId: uploadTxnId,
      };

      const restSendMedia = async () => {
        const t = (mx as any).getAccessToken?.();
        const base = (mx as any).baseUrl || 'https://matrix.example.com';
        const res = await fetch(
          `${base}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${uploadTxnId}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
            body: JSON.stringify(msgContent),
          }
        );
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to send');
        }
      };

      // Bypass SDK for encrypted rooms (no E2EE support)
      const isEncrypted = !!(mx as any).isRoomEncrypted?.(roomId);
      if (isEncrypted) {
        await restSendMedia();
        emitLocalMessage(roomId, optimisticMsg as any);
      } else {
        try {
          await mx.sendMessage(roomId, msgContent as any, uploadTxnId);
          emitLocalMessage(roomId, optimisticMsg as any);
        } catch {
          await restSendMedia();
          emitLocalMessage(roomId, optimisticMsg as any);
        }
      }
    } catch (e: any) {
      Alert.alert('Upload Failed', e.message || 'Could not send file');
    } finally {
      setSending(false);
    }
  }, [mx, roomId]);

  // ── Photo library ────────────────────────────────────────────────────────

  const handlePhotoLibrary = useCallback(async () => {
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8, selectionLimit: 1 });
    if (result.didCancel || result.errorCode) return;
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    await uploadAndSend(
      asset.uri,
      asset.fileName || 'image.jpg',
      asset.type || 'image/jpeg',
      'm.image',
    );
  }, [uploadAndSend]);

  // ── Camera ───────────────────────────────────────────────────────────────

  const handleCamera = useCallback(async () => {
    const result = await launchCamera({ mediaType: 'photo', quality: 0.8 });
    if (result.didCancel || result.errorCode) return;
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    await uploadAndSend(
      asset.uri,
      asset.fileName || 'photo.jpg',
      asset.type || 'image/jpeg',
      'm.image',
    );
  }, [uploadAndSend]);

  // ── Document picker ──────────────────────────────────────────────────────

  const handleDocument = useCallback(async () => {
    try {
      const results = await DocumentPicker.pick({ type: [DocumentPicker.types.allFiles] });
      const file = results[0];
      if (!file?.uri) return;
      await uploadAndSend(
        file.uri,
        file.name || 'document',
        file.type || 'application/octet-stream',
        'm.file',
      );
    } catch (e) {
      if (DocumentPicker.isCancel(e)) return;
      Alert.alert('Error', 'Could not open document picker');
    }
  }, [uploadAndSend]);

  // ── Geolocation ──────────────────────────────────────────────────────────

  const handleLocation = useCallback(() => {
    const send = () => {
      Geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const mapsUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
          sendMessage(roomId, `Location: ${mapsUrl}`);
        },
        (err) => Alert.alert('Location Error', err.message),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    };

    if (Platform.OS === 'android') {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION)
        .then((status) => {
          if (status === PermissionsAndroid.RESULTS.GRANTED) send();
          else Alert.alert('Permission denied', 'Location access is required');
        });
    } else {
      send();
    }
  }, [roomId, sendMessage]);

  // ── Voice recording ──────────────────────────────────────────────────────

  // Tap-to-toggle voice recording: first tap starts, second tap stops and sends
  const handleVoiceToggle = useCallback(async () => {
    if (isRecording) {
      // ── STOP recording and send ──
      try {
        const uri = await audioRecorderPlayer.stopRecorder();
        audioRecorderPlayer.removeRecordBackListener();
        setIsRecording(false);
        const currentTime = recordingTime;
        setRecordingTime('0:00');
        if (uri && uri !== 'Already stopped' && currentTime !== '0:00') {
          // Verify file exists and is not empty before uploading
          try {
            const stat = await RNFS.stat(uri.replace('file://', ''));
            if (!stat || stat.size === 0) {
              Alert.alert('Recording too short', 'Please record for at least 1 second.');
              return;
            }
          } catch { /* stat failed — try upload anyway */ }
          await uploadAndSend(uri, 'voice-message.m4a', 'audio/m4a', 'm.audio', recordingDurationMsRef.current);
        }
      } catch (e: any) {
        setIsRecording(false);
        setRecordingTime('0:00');
        Alert.alert('Recording Error', e.message || 'Could not save recording');
      }
    } else {
      // ── START recording ──
      try {
        if (Platform.OS === 'android') {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            Alert.alert('Permission denied', 'Microphone access is required');
            return;
          }
        }
        if (Platform.OS === 'ios') {
          const granted: boolean = await NativeModules.VoIPBridge?.requestMicPermission?.() ?? true;
          if (!granted) {
            Alert.alert(
              'Microphone Required',
              'Enable microphone access for Asphalon in Settings.',
              [{ text: 'Cancel', style: 'cancel' }, { text: 'Open Settings', onPress: () => Linking.openSettings() }],
            );
            return;
          }
        }
        // Reset any stuck native recorder state (prior passphrase recording or
        // previous failure can leave the AVAudioSession or file handle locked)
        try {
          await audioRecorderPlayer.stopRecorder();
          audioRecorderPlayer.removeRecordBackListener();
        } catch {}
        // Create a fresh recorder instance to avoid stale native state
        audioRecorderPlayer = new AudioRecorderPlayer();
        // Reset AVAudioSession — react-native-webrtc leaves the session in voiceChat
        // mode after a call, which prevents AVAudioRecorder from creating output files
        if (Platform.OS === 'ios') {
          NativeModules.VoIPBridge?.resetAudioSession?.();
          await new Promise<void>(r => setTimeout(r, 150));
        }
        // Prefix with file:// — RNAudioRecorderPlayer treats bare absolute paths as
        // relative filenames appended to Caches, creating an invalid nested URL.
        // file:// routes into URL(string:) which handles absolute paths correctly.
        const outputPath = Platform.OS === 'ios'
          ? `file://${RNFS.DocumentDirectoryPath}/voice_${Date.now()}.m4a`
          : undefined;
        const audioSet = Platform.OS === 'ios' ? {
          AVEncoderAudioQualityKeyIOS: AVEncoderAudioQualityIOSType.high,
          AVNumberOfChannelsKeyIOS: 1,
          AVFormatIDKeyIOS: AVEncodingOption.aac,
        } : undefined;
        await audioRecorderPlayer.startRecorder(outputPath, audioSet as any);
        // Only set recording state AFTER native recorder actually starts
        setIsRecording(true);
        setRecordingTime('0:00');
        audioRecorderPlayer.addRecordBackListener((e) => {
          recordingDurationMsRef.current = e.currentPosition || 0;
          const secs = Math.floor((e.currentPosition || 0) / 1000);
          const m = Math.floor(secs / 60);
          const s = secs % 60;
          setRecordingTime(`${m}:${s.toString().padStart(2, '0')}`);
        });
      } catch (e: any) {
        console.warn('[voice] startRecorder failed', e);
        setIsRecording(false);
        Alert.alert(
          'Microphone Error',
          'Could not start recording. Make sure Asphalon has microphone permission.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ],
        );
      }
    }
  }, [isRecording, recordingTime, uploadAndSend]);

  // ── Attachment menu ──────────────────────────────────────────────────────

  const showAttachmentMenu = useCallback(() => {
    const options = ['Cancel', 'Photo Library', 'Camera', 'Document', 'Location'];
    const handleChoice = (index: number) => {
      if (index === 1) handlePhotoLibrary();
      else if (index === 2) handleCamera();
      else if (index === 3) handleDocument();
      else if (index === 4) handleLocation();
    };

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: 0, title: 'Share' },
        handleChoice,
      );
    } else {
      Alert.alert('Share', '', [
        { text: 'Photo Library', onPress: () => handleChoice(1) },
        { text: 'Camera', onPress: () => handleChoice(2) },
        { text: 'Document', onPress: () => handleChoice(3) },
        { text: 'Location', onPress: () => handleChoice(4) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }, [handlePhotoLibrary, handleCamera, handleDocument, handleLocation]);

  return (
    <View>
      {/* Reply preview bar */}
      {replyTo && (
        <View style={styles.replyBar}>
          <View style={styles.replyBarContent}>
            <View style={styles.replyStripe} />
            <View style={{ flex: 1 }}>
              <Text style={styles.replyLabel}>Reply to {replyTo.sender.name}</Text>
              <Text style={styles.replyPreview} numberOfLines={1}>{replyTo.message}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClearReply} style={styles.replyClose}>
            <Text style={styles.replyCloseText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}
      {/* Edit preview bar */}
      {editingMessage && (
        <View style={styles.replyBar}>
          <View style={styles.replyBarContent}>
            <View style={[styles.replyStripe, { backgroundColor: '#F59E0B' }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.replyLabel, { color: '#F59E0B' }]}>Editing message</Text>
              <Text style={styles.replyPreview} numberOfLines={1}>{editingMessage.message}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClearEdit} style={styles.replyClose}>
            <Text style={styles.replyCloseText}>✕</Text>
          </TouchableOpacity>
        </View>
      )}
    <View style={styles.container}>
      <PaywallModal
        visible={paywallFeature !== undefined}
        feature={paywallFeature}
        onClose={() => setPaywallFeature(undefined)}
      />
      {/* + Attachments */}
      <TouchableOpacity style={styles.roundButton} onPress={showAttachmentMenu} disabled={sending}>
        <PlusIcon />
      </TouchableOpacity>

      {/* Text input */}
      <TextInput
        ref={textRef}
        style={styles.input}
        placeholder="Message"
        placeholderTextColor={colors.dark_text_2}
        value={message}
        onChangeText={handleChange}
        multiline
        maxLength={2000}
        editable={!isRecording}
      />

      {hasText ? (
        <TouchableOpacity style={[styles.roundButton, styles.sendButton]} onPress={handleSubmit} disabled={sending}>
          <SendIcon />
        </TouchableOpacity>
      ) : (
        <>
          {/* Camera button */}
          <TouchableOpacity style={styles.iconButton} onPress={handleCamera} disabled={sending}>
            <CameraIcon color={colors.dark_svg_2} />
          </TouchableOpacity>

          {/* Mic / recording button — tap to start, tap again to stop & send */}
          <TouchableOpacity
            style={[styles.iconButton, isRecording && styles.recordingActive]}
            onPress={handleVoiceToggle}
            activeOpacity={0.7}
          >
            {isRecording ? (
              <View style={{ alignItems: 'center' }}>
                <RecordingDot />
                <Text style={{ color: '#FF4444', fontSize: 9, marginTop: 2 }}>{recordingTime}</Text>
              </View>
            ) : (
              <MicIcon color={colors.dark_svg_2} />
            )}
          </TouchableOpacity>
        </>
      )}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dark_bg_2,
    borderTopWidth: 1,
    borderTopColor: colors.dark_border_1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  replyBarContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  replyStripe: {
    width: 3,
    height: 36,
    borderRadius: 2,
    backgroundColor: colors.green_1,
  },
  replyLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.green_1,
    marginBottom: 2,
  },
  replyPreview: {
    fontSize: 13,
    color: colors.dark_text_2,
  },
  replyClose: {
    padding: 6,
  },
  replyCloseText: {
    fontSize: 16,
    color: colors.dark_text_2,
    fontWeight: '600',
  },
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: colors.dark_bg_2,
    borderTopWidth: 1,
    borderTopColor: colors.dark_border_2,
    gap: 6,
  },
  roundButton: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.green_1,
    justifyContent: 'center', alignItems: 'center',
    flexShrink: 0,
  },
  sendButton: {
    backgroundColor: colors.green_1,
  },
  iconButton: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
    flexShrink: 0,
  },
  recordingActive: {
    backgroundColor: 'rgba(255,68,68,0.15)',
  },
  input: {
    flex: 1,
    backgroundColor: colors.dark_hover_1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.dark_text_1,
    maxHeight: 100,
  },
});
