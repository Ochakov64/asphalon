import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { RTCView, mediaDevices } from 'react-native-webrtc';
import { CallEvent } from 'matrix-js-sdk';
import { CallState } from 'matrix-js-sdk/lib/webrtc/call';
import { useAtom } from 'jotai';
import { activeCallAtom } from '../hooks/callAtoms';
import { useCall } from '../hooks/useCall';
import { useMatrixClient } from '../hooks/useMatrixClient';
import { colors } from '../whatsapp-ui/theme/colors';

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function CallScreen() {
  const [activeCall] = useAtom(activeCallAtom);
  const { endCall } = useCall();
  const mx = useMatrixClient();
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [callState, setCallState] = useState<string>('');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const call = activeCall;
  const isVideo = call?.type === 'video';
  const remoteStream = call?.getRemoteFeeds()?.[0]?.stream ?? null;
  const localStream = call?.localUsermediaStream ?? null;

  const roomName = call ? (() => {
    const roomId = (call as any).roomId as string | undefined;
    if (!roomId) return 'Unknown';
    const shortify = (n: string) =>
      n.startsWith('@') && n.includes(':') ? n.replace(/^@/, '').split(':')[0] : n;
    const opponent = (call as any).getOpponentMember?.()?.name as string | undefined;
    if (opponent) return shortify(opponent);
    const manualName = (mx as any)?._roomNames?.[roomId];
    if (manualName) return shortify(manualName);
    const room = mx?.getRoom(roomId);
    return shortify(room?.name ?? roomId.split(':')[0].substring(1) ?? 'Unknown');
  })() : '';

  // Call state listener
  useEffect(() => {
    if (!call) return;

    const onState = (st: CallState) => {
      setCallState(st);

      if (st === CallState.Connected) {
        // Start the elapsed-time timer
        if (!timerRef.current) {
          timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
        }
      }
    };

    call.on(CallEvent.State, onState);

    return () => {
      call.off(CallEvent.State, onState);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [call]);

  const handleMute = useCallback(() => {
    if (!call) return;
    call.setMicrophoneMuted(!muted);
    setMuted(m => !m);
  }, [call, muted]);

  const handleSpeaker = useCallback(() => {
    const next = !speakerOn;
    setSpeakerOn(next);
    (mediaDevices as any).setAudioOutputDevice?.(next ? 'speaker' : 'earpiece')
      ?? (mediaDevices as any)._setAudioOutputDevice?.(next ? 'speaker' : 'earpiece');
  }, [speakerOn]);

  const handleFlipCamera = useCallback(() => {
    if (!call || !isVideo) return;
    const localStream = call?.localUsermediaStream;
    if (localStream) {
      const videoTracks = localStream.getVideoTracks?.();
      if (videoTracks && videoTracks.length > 0) {
        const videoTrack = videoTracks[0];
        if ((videoTrack as any)._switchCamera) {
          (videoTrack as any)._switchCamera();
        }
      }
    }
  }, [call, isVideo]);

  const statusLabel = () => {
    if (!call) return '';
    if (callState === CallState.Connected) return formatDuration(elapsed);
    if (callState === CallState.Connecting) return 'Connecting…';
    if (callState === CallState.Ringing) return 'Ringing…';
    return 'Calling…';
  };

  if (!call) return null;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {/* Remote video background */}
      {isVideo && remoteStream ? (
        <RTCView
          streamURL={(remoteStream as any).toURL()}
          style={styles.remoteVideo}
          objectFit="cover"
        />
      ) : (
        <View style={styles.voiceBg} />
      )}

      {/* Local video PiP */}
      {isVideo && localStream ? (
        <RTCView
          streamURL={(localStream as any).toURL()}
          style={styles.localVideo}
          objectFit="cover"
          mirror
        />
      ) : null}

      <SafeAreaView style={styles.overlay}>
        {/* Top: caller name + status */}
        <View style={styles.topInfo}>
          <Text style={styles.callerName}>{roomName}</Text>
          <Text style={styles.callStatus}>{statusLabel()}</Text>
        </View>

        {/* Bottom controls */}
        <View style={styles.controls}>
          <TouchableOpacity
            style={[styles.ctrlBtn, muted && styles.ctrlBtnActive]}
            onPress={handleMute}
          >
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x={9} y={1} width={6} height={11} rx={3} />
              <Path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <Path d="M12 19v4M8 23h8" />
              {muted && <Path d="M1 1l22 22" stroke="#fff" strokeWidth={2.5} />}
            </Svg>
            <Text style={styles.ctrlLabel}>{muted ? 'Unmute' : 'Mute'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.endBtn} onPress={endCall}>
            <View style={styles.endIcon} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ctrlBtn, speakerOn && styles.ctrlBtnActive]}
            onPress={handleSpeaker}
          >
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M11 5L6 9H2v6h4l5 4V5z" fill={speakerOn ? '#fff' : 'none'} />
              {speakerOn && (
                <>
                  <Path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  <Path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </>
              )}
            </Svg>
            <Text style={styles.ctrlLabel}>Speaker</Text>
          </TouchableOpacity>

          {isVideo && (
            <TouchableOpacity style={styles.ctrlBtn} onPress={handleFlipCamera}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <Circle cx="12" cy="13" r="4" />
                <Path d="M3 8h2M19 8h2" strokeWidth={1.5} />
              </Svg>
              <Text style={styles.ctrlLabel}>Flip</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  remoteVideo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  localVideo: {
    position: 'absolute', top: 60, right: 16,
    width: 100, height: 140, borderRadius: 10,
    zIndex: 10, overflow: 'hidden',
  },
  voiceBg: { flex: 1, backgroundColor: '#1a1a2e' },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'space-between',
  },
  topInfo: { alignItems: 'center', paddingTop: 60 },
  callerName: { fontSize: 28, fontWeight: '700', color: '#fff', marginBottom: 8 },
  callStatus: { fontSize: 16, color: 'rgba(255,255,255,0.7)' },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 48,
    paddingHorizontal: 24,
  },
  ctrlBtn: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  ctrlBtnActive: { backgroundColor: 'rgba(255,255,255,0.4)' },
  ctrlLabel: { fontSize: 11, color: '#fff', marginTop: 4 },
  endBtn: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: '#EF4444',
    justifyContent: 'center', alignItems: 'center',
  },
  endIcon: {
    width: 36, height: 10, borderRadius: 5,
    backgroundColor: '#fff',
    transform: [{ rotate: '135deg' }],
  },
});
