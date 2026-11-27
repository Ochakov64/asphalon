import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, Image, StyleSheet, TouchableOpacity, ActivityIndicator,
  Linking, Modal, SafeAreaView, Dimensions, Alert, Share, ActionSheetIOS, Platform,
  TouchableWithoutFeedback,
} from 'react-native';
import MessageActionMenu from '../../../components/MessageActionMenu';
import ReactionsPickerModal from '../../../components/ReactionsPickerModal';
import { useMessageReactions } from '../../../hooks/useMessageReactions';
import { useMessageEditing } from '../../../hooks/useMessageEditing';
import Svg, { Path, Polyline, Line } from 'react-native-svg';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import { CameraRoll, iosRequestAddOnlyGalleryPermission } from '@react-native-camera-roll/camera-roll';
import RNFS from 'react-native-fs';
import { MessageDisplay, FileDisplay, dateHandler } from '@asphalon/shared';
import { colors } from '../../theme/colors';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useTheme } from '../../../hooks/useTheme';
import { usePremium } from '../../../hooks/usePremium';
import { useMessageStatus } from '../../adapters/hooks';

// Module-level player instance shared across all audio messages
const audioPlayer = new AudioRecorderPlayer();

type MessageProps = {
  message: MessageDisplay;
  isMe: boolean;
  isGroup: boolean;
  onReply?: (msg: MessageDisplay) => void;
  onEdit?: (msg: MessageDisplay) => void;
};

function useMediaSource(rawUrl: string): { uri: string; headers?: Record<string, string> } | null {
  const mx = useMatrixClient();
  if (!rawUrl) return null;

  if (rawUrl.startsWith('mxc://') && mx) {
    const token = mx.getAccessToken();
    // Try authenticated endpoint first (Synapse 1.98+ requires it)
    const authUrl = mx.mxcUrlToHttp(rawUrl, 1200, 900, 'scale', false, false, true) ?? null;
    // Fall back to unauthenticated if no auth URL
    const unauthUrl = mx.mxcUrlToHttp(rawUrl, 1200, 900, 'scale', false, false, false) ?? null;
    const uri = authUrl ?? unauthUrl;
    if (!uri) return null;
    return token ? { uri, headers: { Authorization: `Bearer ${token}` } } : { uri };
  }

  return { uri: rawUrl };
}

function useMediaDownloadUrl(rawUrl: string): string {
  const mx = useMatrixClient();
  if (!rawUrl || !rawUrl.startsWith('mxc://') || !mx) return rawUrl;
  // Try authenticated endpoint first (/_matrix/client/v1/media/download/)
  return mx.mxcUrlToHttp(rawUrl, undefined, undefined, undefined, false, false, true)
    ?? mx.mxcUrlToHttp(rawUrl, undefined, undefined, undefined, false, false, false)
    ?? rawUrl;
}

const DownloadIcon = ({ color }: { color: string }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24"
    fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Polyline points="8 17 12 21 16 17" />
    <Line x1="12" y1="12" x2="12" y2="21" />
    <Path d="M20.88 18.09A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.29" />
  </Svg>
);

function ImageViewer({ rawUrl, name, onClose }: { rawUrl: string; name: string; onClose: () => void }) {
  const { width, height } = Dimensions.get('window');
  const mx = useMatrixClient();
  const source = useMediaSource(rawUrl);
  const downloadUrl = useMediaDownloadUrl(rawUrl);
  const token = (mx as any)?.getAccessToken?.() ?? '';

  const saveToPhotos = async () => {
    // Request permission before saving — try the permission API, skip if unavailable
    if (Platform.OS === 'ios') {
      try {
        const permission = await iosRequestAddOnlyGalleryPermission();
        if (permission !== 'granted' && permission !== 'limited') {
          Alert.alert('Permission Denied', 'Please allow Photos access in Settings to save images.');
          return;
        }
      } catch {
        // Permission module unavailable — proceed anyway, saveAsset will trigger system prompt
      }
    }
    const ext = name.split('.').pop() || 'jpg';
    const tmpPath = `${RNFS.TemporaryDirectoryPath}/${Date.now()}.${ext}`;
    const result = await RNFS.downloadFile({
      fromUrl: downloadUrl,
      toFile: tmpPath,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).promise;
    if (result.statusCode < 200 || result.statusCode >= 300) {
      throw new Error(`Download failed: HTTP ${result.statusCode}`);
    }
    try {
      await CameraRoll.saveAsset(`file://${tmpPath}`, { type: 'auto' });
      Alert.alert('Saved', 'Saved to your Photos.');
    } catch (saveErr: any) {
      try {
        await Share.share({ url: `file://${tmpPath}`, title: name });
      } catch {
        Alert.alert('Save Failed', `Could not save: ${saveErr?.message ?? String(saveErr)}`);
      }
    } finally {
      RNFS.unlink(tmpPath).catch(() => {});
    }
  };

  const saveToFiles = async () => {
    // Download with auth first, then share the local file so the Share sheet can read it
    const ext = name.split('.').pop() || 'jpg';
    const tmpPath = `${RNFS.TemporaryDirectoryPath}/${Date.now()}.${ext}`;
    const result = await RNFS.downloadFile({
      fromUrl: downloadUrl,
      toFile: tmpPath,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).promise;
    if (result.statusCode < 200 || result.statusCode >= 300) {
      throw new Error(`Download failed: HTTP ${result.statusCode}`);
    }
    await Share.share({ url: `file://${tmpPath}`, title: name });
    RNFS.unlink(tmpPath).catch(() => {});
  };

  const handleSave = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancel', 'Save to Photos', 'Save to Files'], cancelButtonIndex: 0 },
        async (idx) => {
          if (idx === 1) {
            try {
              await saveToPhotos();
            } catch (err: any) {
              Alert.alert('Error', `Could not save to Photos: ${err?.message ?? String(err)}`);
            }
          } else if (idx === 2) {
            try {
              await saveToFiles();
            } catch {
              Alert.alert('Error', 'Could not save file.');
            }
          }
        }
      );
    } else {
      saveToFiles().catch(() => {
        if (downloadUrl) Linking.openURL(downloadUrl);
      });
    }
  };

  if (!source) return null;

  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={viewerStyles.container}>
        <View style={viewerStyles.header}>
          <TouchableOpacity onPress={onClose} style={viewerStyles.closeBtn}>
            <Text style={viewerStyles.closeText}>✕</Text>
          </TouchableOpacity>
          <Text style={viewerStyles.titleText} numberOfLines={1}>{name}</Text>
          <TouchableOpacity style={viewerStyles.downloadBtn} onPress={handleSave}>
            <DownloadIcon color="#fff" />
          </TouchableOpacity>
        </View>
        <Image
          source={source}
          style={{ width, height: height - 100 }}
          resizeMode="contain"
          onError={() => {}}
        />
      </SafeAreaView>
    </Modal>
  );
}

function AudioPlayer({ rawUrl, durationMs }: { rawUrl: string; durationMs?: number }) {
  const mx = useMatrixClient();
  const [playing, setPlaying] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [progress, setProgress] = useState(0);
  const [durationLabel, setDurationLabel] = useState(() => {
    if (!durationMs || durationMs <= 0) return '0:00';
    const s = Math.floor(durationMs / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });
  const [positionLabel, setPositionLabel] = useState('0:00');
  // Track the locally downloaded temp file so we can clean it up
  const tmpFileRef = useRef<string | null>(null);

  const fmt = (ms: number) => {
    const s = Math.floor(Math.max(0, ms) / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  // Update label when prop changes (e.g. optimistic→real message dedup)
  useEffect(() => {
    if (durationMs && durationMs > 0 && !playing) {
      setDurationLabel(fmt(durationMs));
    }
  }, [durationMs]);

  useEffect(() => {
    return () => {
      audioPlayer.stopPlayer().catch(() => {});
      audioPlayer.removePlayBackListener();
      if (tmpFileRef.current) {
        RNFS.unlink(tmpFileRef.current).catch(() => {});
        tmpFileRef.current = null;
      }
    };
  }, []);

  const togglePlay = async () => {
    if (playing) {
      try { await audioPlayer.stopPlayer(); } catch {}
      audioPlayer.removePlayBackListener();
      setPlaying(false);
      // Keep the cached file for replaying without re-downloading
      return;
    }

    try {
      let localPath: string;

      // AVPlayer cannot inject HTTP headers — always download to cache with Bearer token first.
      if (tmpFileRef.current) {
        // Reuse already-downloaded file
        localPath = tmpFileRef.current;
      } else if (rawUrl.startsWith('mxc://') || rawUrl.startsWith('http')) {
        const token = mx?.getAccessToken() ?? '';
        let httpUrl = rawUrl;
        if (rawUrl.startsWith('mxc://')) {
          httpUrl = mx?.mxcUrlToHttp(rawUrl, undefined, undefined, undefined, false, false, true)
            ?? mx?.mxcUrlToHttp(rawUrl, undefined, undefined, undefined, false, false, false)
            ?? rawUrl.replace('mxc://', 'https://matrix.example.com/_matrix/media/v3/download/');
        }
        // Use .m4a — AVPlayer handles it and Matrix audio is typically AAC-in-M4A
        const tmpPath = `${RNFS.CachesDirectoryPath}/audio_${Date.now()}.m4a`;
        const dlResult = await RNFS.downloadFile({
          fromUrl: httpUrl,
          toFile: tmpPath,
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }).promise;
        if (dlResult.statusCode < 200 || dlResult.statusCode >= 300) {
          console.warn('[audio] Download HTTP', dlResult.statusCode, 'for', httpUrl.substring(0, 80));
          throw new Error(`Download failed: HTTP ${dlResult.statusCode}`);
        }
        tmpFileRef.current = tmpPath;
        localPath = tmpPath;
      } else {
        localPath = rawUrl;
      }

      await audioPlayer.startPlayer(`file://${localPath}`);
      audioPlayer.addPlayBackListener(e => {
        const dur = e.duration > 0 ? e.duration : 1;
        setProgress(e.currentPosition / dur);
        setPositionLabel(fmt(e.currentPosition));
        setDurationLabel(fmt(e.duration));
        if (e.currentPosition >= e.duration && e.duration > 0) {
          setPlaying(false);
          setProgress(0);
          audioPlayer.stopPlayer().catch(() => {});
          audioPlayer.removePlayBackListener();
        }
      });
      setPlaying(true);
    } catch (e: any) {
      console.warn('[audio] Playback failed:', e?.message);
      setLoadError(true);
    }
  };

  if (loadError) {
    return (
      <View style={audioStyles.container}>
        <Text style={{ color: colors.dark_text_2, fontSize: 13 }}>Failed to load audio</Text>
      </View>
    );
  }

  return (
    <TouchableOpacity style={audioStyles.container} onPress={togglePlay} activeOpacity={0.8}>
      {/* Play / Pause icon */}
      <View style={audioStyles.playBtn}>
        {playing ? (
          <View style={audioStyles.pauseWrap}>
            <View style={audioStyles.pauseBar} />
            <View style={audioStyles.pauseBar} />
          </View>
        ) : (
          <View style={audioStyles.playTriangle} />
        )}
      </View>
      {/* Progress track */}
      <View style={audioStyles.trackBg}>
        <View style={[audioStyles.trackFill, { flex: progress }]} />
        <View style={[audioStyles.trackEmpty, { flex: 1 - progress }]} />
      </View>
      {/* Time */}
      <Text style={audioStyles.timeLabel}>{playing ? positionLabel : durationLabel}</Text>
    </TouchableOpacity>
  );
}

function ImageAttachment({ f }: { f: FileDisplay['file'] }) {
  const mx = useMatrixClient();
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const tmpRef = useRef<string | null>(null);

  useEffect(() => {
    if (!f.url) return;
    let cancelled = false;
    (async () => {
      try {
        let httpUrl = f.url;
        if (f.url.startsWith('mxc://') && mx) {
          httpUrl = mx.mxcUrlToHttp(f.url, undefined, undefined, undefined, false, false, true)
            ?? mx.mxcUrlToHttp(f.url, undefined, undefined, undefined, false, false, false)
            ?? f.url;
        }
        const token = (mx as any)?.getAccessToken?.() ?? '';
        const tmpPath = `${RNFS.CachesDirectoryPath}/img_${Date.now()}.jpg`;
        const result = await RNFS.downloadFile({
          fromUrl: httpUrl,
          toFile: tmpPath,
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }).promise;
        if (!cancelled && result.statusCode >= 200 && result.statusCode < 300) {
          tmpRef.current = tmpPath;
          setLocalUri(`file://${tmpPath}`);
        } else if (!cancelled) {
          console.warn('[image] Download HTTP', result.statusCode, 'for', httpUrl.substring(0, 80));
        }
      } catch (e: any) {
        console.warn('[image] Download failed:', e?.message);
      }
    })();
    return () => {
      cancelled = true;
      if (tmpRef.current) {
        RNFS.unlink(tmpRef.current).catch(() => {});
        tmpRef.current = null;
      }
    };
  }, [f.url]);

  if (!localUri) {
    return <View style={styles.imageAttachment}><ActivityIndicator color={colors.green_1} /></View>;
  }
  return (
    <>
      <TouchableOpacity onPress={() => setViewerOpen(true)} activeOpacity={0.85}>
        <Image source={{ uri: localUri }} style={styles.imageAttachment} resizeMode="cover" />
        <View style={styles.imageTapHint}>
          <Text style={styles.imageTapHintText}>Tap to view</Text>
        </View>
      </TouchableOpacity>
      {viewerOpen && <ImageViewer rawUrl={f.url} name={f.name} onClose={() => setViewerOpen(false)} />}
    </>
  );
}

function AttachmentView({ file }: { file: FileDisplay }) {
  const { file: f, type } = file;
  const source = useMediaSource(f.url);

  if (type === 'IMAGE') {
    return <ImageAttachment f={f} />;
  }

  // Audio messages get an inline player
  if (type === 'AUDIO') {
    return <AudioPlayer rawUrl={f.url} durationMs={f.duration} />;
  }

  const iconLabel = type === 'VIDEO' ? 'VID' : 'FILE';
  const downloadUrl = source?.uri ?? f.url;
  return (
    <TouchableOpacity
      style={styles.fileAttachment}
      onPress={async () => {
        try {
          await Share.share({ url: downloadUrl, title: f.name, message: f.name });
        } catch {
          if (downloadUrl) Linking.openURL(downloadUrl);
        }
      }}
    >
      <View style={styles.fileIconLabel}>
        <Text style={styles.fileIconLabelText}>{iconLabel}</Text>
      </View>
      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={1}>{f.name}</Text>
        {f.size > 0 && (
          <Text style={styles.fileSize}>
            {f.size < 1024 ? `${f.size} B` :
             f.size < 1048576 ? `${(f.size / 1024).toFixed(1)} KB` :
             `${(f.size / 1048576).toFixed(1)} MB`}
          </Text>
        )}
        <Text style={styles.fileDownloadHint}>Tap to save</Text>
      </View>
    </TouchableOpacity>
  );
}

const viewerStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeBtn: { padding: 8 },
  closeText: { fontSize: 22, color: '#fff', fontWeight: '600' },
  titleText: { flex: 1, color: '#ccc', fontSize: 13, textAlign: 'center', marginHorizontal: 8 },
  downloadBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.green_1,
    justifyContent: 'center', alignItems: 'center',
  },
});

const audioStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    minWidth: 180,
  },
  playBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: colors.green_1,
    justifyContent: 'center', alignItems: 'center',
  },
  pauseWrap: { flexDirection: 'row', gap: 3 },
  pauseBar: { width: 3, height: 12, backgroundColor: '#fff', borderRadius: 1.5 },
  playTriangle: {
    width: 0, height: 0,
    borderTopWidth: 6, borderBottomWidth: 6, borderLeftWidth: 10,
    borderTopColor: 'transparent', borderBottomColor: 'transparent',
    borderLeftColor: '#fff',
    marginLeft: 2,
  },
  trackBg: {
    flex: 1, height: 3, borderRadius: 1.5,
    flexDirection: 'row', overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  trackFill: { backgroundColor: colors.green_1, borderRadius: 1.5 },
  trackEmpty: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 1.5 },
  timeLabel: { fontSize: 11, color: colors.dark_text_2, minWidth: 32, textAlign: 'right' },
});

function CheckMark({ status }: { status: 'sent' | 'delivered' | 'read' }) {
  const color = status === 'read' ? '#53BDEB' : colors.dark_text_2;
  return (
    <View style={{ flexDirection: 'row', marginLeft: 4 }}>
      <Svg width={16} height={11} viewBox="0 0 16 11" fill="none">
        <Path
          d="M11 1L4.5 8.5L1 5.5"
          stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"
        />
        {(status === 'delivered' || status === 'read') && (
          <Path
            d="M15 1L8.5 8.5L7 7"
            stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"
          />
        )}
      </Svg>
    </View>
  );
}

export default function Message({ message, isMe, isGroup, onReply, onEdit }: MessageProps) {
  const { theme } = useTheme();
  const { isPremium } = usePremium();
  const messageStatus = useMessageStatus(message.conversation, message._id, isMe);
  const [actionMenuVisible, setActionMenuVisible] = useState(false);
  const [reactionPickerVisible, setReactionPickerVisible] = useState(false);
  const { addReaction } = useMessageReactions(message.conversation, message._id);
  const { deleteMessage } = useMessageEditing(message.conversation);

  const showPremiumBadge = isMe && isPremium;
  const hasFiles = message.files && message.files.length > 0;
  const isMediaOnly = hasFiles && message.files[0].type !== 'FILE';
  const isLocal = message._id.startsWith('local-') || message._id.startsWith('queued-');

  const handleReact = async (emoji: string) => {
    try { await addReaction(emoji); } catch { Alert.alert('Error', 'Could not add reaction'); }
  };

  const handleDelete = () => {
    Alert.alert('Delete message?', 'This will delete the message for everyone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        deleteMessage(message._id).catch(() => Alert.alert('Error', 'Could not delete message'));
      }},
    ]);
  };

  return (
    <TouchableOpacity
      onLongPress={() => setActionMenuVisible(true)}
      activeOpacity={1}
      style={[styles.container, isMe ? styles.sentContainer : styles.receivedContainer]}
    >
      <View style={[
        styles.bubble,
        isMe ? styles.sentBubble : styles.receivedBubble,
        { backgroundColor: isMe ? theme.bubbleMine : theme.bubbleTheirs },
      ]}>
        {!isMe && isGroup && (
          <Text style={styles.senderName}>{message.sender.name}</Text>
        )}

        {message.replyTo && (
          <View style={replyStyles.quote}>
            <View style={replyStyles.bar} />
            <View style={replyStyles.content}>
              <Text style={replyStyles.sender} numberOfLines={1}>{message.replyTo.senderName}</Text>
              <Text style={replyStyles.text} numberOfLines={2}>{message.replyTo.text}</Text>
            </View>
          </View>
        )}

        {hasFiles && message.files.map((file, i) => (
          <AttachmentView key={i} file={file} />
        ))}

        {(!isMediaOnly || !hasFiles) && message.message ? (
          <Text style={styles.messageText}>{message.message}</Text>
        ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 2 }}>
          {showPremiumBadge && <Text style={{ fontSize: 10, marginRight: 3 }}>⭐</Text>}
          {(message as any).isUnsent && <Text style={{ fontSize: 12, marginRight: 3, color: colors.dark_text_2 }}>⏳</Text>}
          <Text style={styles.timestamp}>
            {message.expiresAt ? '⏱ ' : ''}
            {typeof message.createdAt === 'string'
              ? dateHandler(message.createdAt)
              : dateHandler(new Date(message.createdAt))}
          </Text>
          {isMe && <CheckMark status={messageStatus} />}
        </View>
      </View>

      {message.reactions && message.reactions.length > 0 && (
        <View style={[reactionStyles.row, isMe ? reactionStyles.rowSent : reactionStyles.rowReceived]}>
          {message.reactions.map(r => (
            <TouchableOpacity
              key={r.emoji}
              style={[reactionStyles.chip, r.byMe && reactionStyles.chipMine]}
              onPress={() => handleReact(r.emoji)}
            >
              <Text style={reactionStyles.chipText}>{r.emoji} {r.count}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <MessageActionMenu
        visible={actionMenuVisible}
        isOwnMessage={isMe}
        onClose={() => setActionMenuVisible(false)}
        onReact={() => { setActionMenuVisible(false); setReactionPickerVisible(true); }}
        onReply={() => { setActionMenuVisible(false); onReply?.(message); }}
        onEdit={isMe && !isLocal ? () => { setActionMenuVisible(false); onEdit?.(message); } : undefined}
        onDelete={isMe && !isLocal ? handleDelete : undefined}
      />
      <ReactionsPickerModal
        visible={reactionPickerVisible}
        onSelectReaction={handleReact}
        onClose={() => setReactionPickerVisible(false)}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 4, marginBottom: 2 },
  sentContainer: { alignItems: 'flex-end' },
  receivedContainer: { alignItems: 'flex-start' },
  bubble: { maxWidth: '65%', paddingTop: 6, paddingRight: 7, paddingBottom: 8, paddingLeft: 9, borderRadius: 7.5 },
  sentBubble: { backgroundColor: colors.green_3, borderBottomRightRadius: 2 },
  receivedBubble: { backgroundColor: '#1E2A31', borderBottomLeftRadius: 2 },
  senderName: { fontSize: 13, fontWeight: '600', color: colors.green_1, marginBottom: 4 },
  messageText: { fontSize: 15, color: colors.dark_text_1, lineHeight: 20, marginBottom: 4 },
  timestamp: { fontSize: 11, color: colors.dark_text_2, alignSelf: 'flex-end', marginTop: 2 },
  imageAttachment: { width: 200, height: 150, borderRadius: 8 },
  imageTapHint: { position: 'absolute', bottom: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  imageTapHintText: { fontSize: 10, color: '#fff' },
  imagePlaceholder: { width: 200, height: 80, borderRadius: 8, backgroundColor: colors.dark_hover_1, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  imagePlaceholderText: { color: colors.dark_text_2, fontSize: 14 },
  fileAttachment: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: 8,
    padding: 8, marginBottom: 4, minWidth: 160,
  },
  fileIconLabel: {
    width: 36, height: 36, borderRadius: 6,
    backgroundColor: colors.green_1,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 8,
  },
  fileIconLabelText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  fileInfo: { flex: 1 },
  fileName: { fontSize: 13, color: colors.dark_text_1, fontWeight: '500' },
  fileSize: { fontSize: 11, color: colors.dark_text_2, marginTop: 2 },
  fileDownloadHint: { fontSize: 10, color: colors.green_1, marginTop: 2 },
});

const reactionStyles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 3, marginBottom: 1 },
  rowSent: { justifyContent: 'flex-end', paddingRight: 4 },
  rowReceived: { justifyContent: 'flex-start', paddingLeft: 4 },
  chip: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1, borderColor: 'transparent',
  },
  chipMine: { borderColor: colors.green_1 },
  chipText: { fontSize: 13, color: colors.dark_text_1 },
});

const replyStyles = StyleSheet.create({
  quote: {
    flexDirection: 'row', alignItems: 'stretch',
    backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: 6,
    marginBottom: 6, overflow: 'hidden',
  },
  bar: { width: 3, backgroundColor: colors.green_1 },
  content: { flex: 1, paddingHorizontal: 8, paddingVertical: 5 },
  sender: { fontSize: 12, fontWeight: '600', color: colors.green_1, marginBottom: 2 },
  text: { fontSize: 12, color: colors.dark_text_2, lineHeight: 16 },
});
