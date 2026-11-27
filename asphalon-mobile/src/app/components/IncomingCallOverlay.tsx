import React, { useEffect } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, Vibration, Platform, Alert, Linking, NativeModules } from 'react-native';
import { Svg, Path } from 'react-native-svg';
import { useAtom } from 'jotai';
import { CallEvent } from 'matrix-js-sdk';
import { CallState } from 'matrix-js-sdk/lib/webrtc/call';
import { activeCallAtom, incomingCallAtom, callHistoryAtom } from '../hooks/callAtoms';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { colors } from '../whatsapp-ui/theme/colors';

const PhoneAnswerIcon = () => (
  <Svg width={32} height={32} viewBox="0 0 24 24" fill="white">
    <Path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56-.35-.12-.74-.03-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z" />
  </Svg>
);

const PhoneDeclineIcon = () => (
  <Svg width={32} height={32} viewBox="0 0 24 24" fill="white" style={{ transform: [{ rotate: '135deg' }] }}>
    <Path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56-.35-.12-.74-.03-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z" />
  </Svg>
);

export default function IncomingCallOverlay() {
  const mx = useMatrixClient();
  const [incoming, setIncoming] = useAtom(incomingCallAtom);
  const [, setActive] = useAtom(activeCallAtom);
  const [, setHistory] = useAtom(callHistoryAtom);

  useEffect(() => {
    if (!incoming) return;
    const pattern = [0, 800, 600, 800, 600];
    Vibration.vibrate(pattern, true);

    // Caller hanging up before we answer must dismiss the overlay and stop
    // the buzzer. matrix-js-sdk fires CallEvent.State → Ended for that.
    const rid = incoming.roomId || '';
    const rawRname = (incoming as any).getOpponentMember?.()?.name
      || mx?.getRoom(rid)?.name
      || rid;
    const rname = rawRname.startsWith('@') && rawRname.includes(':')
      ? rawRname.replace(/^@/, '').split(':')[0]
      : rawRname;
    const video = incoming.type === 'video';
    const handleStateChange = (state: CallState) => {
      if (state !== CallState.Ended) return;
      Vibration.cancel();
      setHistory((prev) => {
        const safe = Array.isArray(prev) ? prev : [];
        if (safe.some((r) => r.id === incoming.callId)) return safe;
        return [
          {
            id: incoming.callId,
            roomId: rid,
            roomName: rname,
            type: video ? 'video' : 'voice',
            direction: 'incoming' as const,
            startedAt: new Date().toISOString(),
            endedAt: new Date().toISOString(),
            status: 'missed' as const,
          },
          ...safe,
        ];
      });
      setIncoming(null);
    };
    incoming.on(CallEvent.State, handleStateChange);

    return () => {
      Vibration.cancel();
      incoming.off?.(CallEvent.State, handleStateChange);
    };
  }, [incoming, setIncoming, setHistory, mx]);

  if (!incoming) return null;

  const roomId = incoming.roomId || '';
  const room = mx?.getRoom(roomId);
  // Prefer the partner's display name for DMs, fall back to the short form of
  // the room/user id rather than "@alice:matrix.example.com".
  const opponentName = (incoming as any).getOpponentMember?.()?.name as string | undefined;
  const rawName = opponentName || room?.name || roomId;
  const roomName = rawName.startsWith('@') && rawName.includes(':')
    ? rawName.replace(/^@/, '').split(':')[0]
    : rawName;
  const isVideo = incoming.type === 'video';

  const handleAnswer = async () => {
    if (Platform.OS === 'ios') {
      const granted: boolean = await NativeModules.VoIPBridge?.requestMicPermission?.() ?? true;
      if (!granted) {
        Alert.alert(
          'Microphone Required',
          'Enable microphone in Settings to take calls.',
          [{ text: 'Cancel', style: 'cancel' }, { text: 'Settings', onPress: () => Linking.openSettings() }],
        );
        return;
      }
    }
    // Attach listener BEFORE answer() so early Connected/Ended transitions aren't missed
    incoming.on(CallEvent.State, (state: CallState) => {
      if (state === CallState.Ended) {
        setActive(null);
        setHistory((prev) => {
          const safe = Array.isArray(prev) ? prev : [];
          return safe.map((r) =>
            r.id === incoming.callId ? { ...r, endedAt: new Date().toISOString() } : r,
          );
        });
      }
    });
    incoming.answer();
    setActive(incoming);
    setIncoming(null);
    setHistory((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      return [
        {
          id: incoming.callId,
          roomId,
          roomName,
          type: isVideo ? 'video' : 'voice',
          direction: 'incoming',
          startedAt: new Date().toISOString(),
          status: 'answered',
        },
        ...safe,
      ];
    });
  };

  const handleDecline = () => {
    try {
      incoming.reject();
    } catch {
      // Call already left ringing state (caller hung up before user tapped Decline)
    }
    setIncoming(null);
    setHistory((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      return [
        {
          id: incoming.callId,
          roomId,
          roomName,
          type: isVideo ? 'video' : 'voice',
          direction: 'incoming',
          startedAt: new Date().toISOString(),
          endedAt: new Date().toISOString(),
          status: 'declined',
        },
        ...safe,
      ];
    });
  };

  const initials = roomName
    .replace(/^[#!]/, '')
    .split(/[\s:_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('');

  return (
    <Modal visible transparent={false} animationType="slide" presentationStyle="fullScreen">
      <View style={styles.container}>
        <View style={styles.topBlock}>
          <Text style={styles.subtitle}>Asphalon {isVideo ? 'Video' : 'Voice'} Call</Text>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials || '·'}</Text>
          </View>
          <Text style={styles.name}>{roomName}</Text>
          <Text style={styles.statusLine}>incoming…</Text>
        </View>
        <View style={styles.bottomBlock}>
          <View style={styles.buttonCol}>
            <TouchableOpacity style={[styles.btn, styles.decline]} onPress={handleDecline} activeOpacity={0.8}>
              <PhoneDeclineIcon />
            </TouchableOpacity>
            <Text style={styles.btnLabel}>Decline</Text>
          </View>
          <View style={styles.buttonCol}>
            <TouchableOpacity style={[styles.btn, styles.answer]} onPress={handleAnswer} activeOpacity={0.8}>
              <PhoneAnswerIcon />
            </TouchableOpacity>
            <Text style={styles.btnLabel}>Accept</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.dark_bg_1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 100,
    paddingBottom: 80,
    paddingHorizontal: 32,
  },
  topBlock: { alignItems: 'center' },
  bottomBlock: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },
  subtitle: { fontSize: 14, color: colors.dark_text_2, marginBottom: 24, letterSpacing: 0.5 },
  avatar: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: colors.dark_bg_2,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 24,
  },
  avatarText: { color: colors.dark_text_1, fontSize: 44, fontWeight: '600' },
  name: { fontSize: 28, fontWeight: '600', color: colors.dark_text_1, textAlign: 'center', marginBottom: 8 },
  statusLine: { fontSize: 15, color: colors.dark_text_2 },
  buttonCol: { alignItems: 'center', gap: 10 },
  btn: {
    width: 72, height: 72, borderRadius: 36,
    justifyContent: 'center', alignItems: 'center',
  },
  decline: { backgroundColor: '#EF4444' },
  answer: { backgroundColor: '#22C55E' },
  btnLabel: { color: colors.dark_text_2, fontSize: 13, fontWeight: '500' },
});
