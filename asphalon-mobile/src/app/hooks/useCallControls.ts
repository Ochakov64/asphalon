import { useCallback, useState } from 'react';

export function useCallControls(call: any) {
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');

  const toggleMute = useCallback(async () => {
    try {
      if (!call) return;

      const newMuteState = !isMuted;
      await call.setLocalAudioMuted(newMuteState);
      setIsMuted(newMuteState);
      console.log('[call] Audio muted:', newMuteState);
    } catch (e) {
      console.warn('[call] Failed to toggle mute:', e);
    }
  }, [call, isMuted]);

  const toggleSpeaker = useCallback(async () => {
    try {
      if (!call) return;

      const newSpeakerState = !isSpeakerOn;
      // In React Native WebRTC, audio routing is typically handled by the native layer
      // For iOS, this would use AVAudioSession
      setIsSpeakerOn(newSpeakerState);
      console.log('[call] Speaker:', newSpeakerState ? 'on' : 'off');
    } catch (e) {
      console.warn('[call] Failed to toggle speaker:', e);
    }
  }, [isSpeakerOn]);

  const flipCamera = useCallback(async () => {
    try {
      if (!call) return;

      const newFacing = cameraFacing === 'front' ? 'back' : 'front';

      // Get video track and attempt to switch camera
      const localStream = call.getLocalStream?.();
      if (localStream) {
        const videoTracks = localStream.getVideoTracks?.();
        if (videoTracks && videoTracks.length > 0) {
          const videoTrack = videoTracks[0];
          // Native switch camera method (if available)
          if ((videoTrack as any)._switchCamera) {
            await (videoTrack as any)._switchCamera();
            setCameraFacing(newFacing);
            console.log('[call] Camera flipped to:', newFacing);
          }
        }
      }
    } catch (e) {
      console.warn('[call] Failed to flip camera:', e);
    }
  }, [call, cameraFacing]);

  const toggleCamera = useCallback(async () => {
    try {
      if (!call) return;

      const localStream = call.getLocalStream?.();
      if (localStream) {
        const videoTracks = localStream.getVideoTracks?.();
        if (videoTracks && videoTracks.length > 0) {
          const videoTrack = videoTracks[0];
          const enabled = videoTrack.enabled;
          videoTrack.enabled = !enabled;
          console.log('[call] Camera:', !enabled ? 'on' : 'off');
        }
      }
    } catch (e) {
      console.warn('[call] Failed to toggle camera:', e);
    }
  }, [call]);

  return {
    isMuted,
    isSpeakerOn,
    cameraFacing,
    toggleMute,
    toggleSpeaker,
    flipCamera,
    toggleCamera,
  };
}
