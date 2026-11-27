import { useCallback, useEffect, useState, useRef } from 'react';
import {
  CallState,
  CallEvent,
  CallType,
  CallErrorCode,
  CallDirection,
} from 'matrix-js-sdk/lib/webrtc/call';
import type { MatrixCall } from 'matrix-js-sdk/lib/webrtc/call';
import { CallEventHandlerEvent } from 'matrix-js-sdk/lib/webrtc/callEventHandler';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { toast } from '../components/Toast';

// ASPHALON: Ringtone audio context
let ringtoneAudio: HTMLAudioElement | null = null;
let ringtoneInterval: ReturnType<typeof setInterval> | null = null;

const startRingtone = () => {
  stopRingtone(); // Stop any existing ringtone

  // Create a simple ringtone using Web Audio API
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

    const playTone = () => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 440; // A4 note
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    };

    // Play tone pattern: ring-ring, pause, ring-ring
    playTone();
    setTimeout(playTone, 200);

    ringtoneInterval = setInterval(() => {
      playTone();
      setTimeout(playTone, 200);
    }, 2000);

  } catch (err) {
    console.warn('Could not create ringtone:', err);
  }
};

const stopRingtone = () => {
  if (ringtoneInterval) {
    clearInterval(ringtoneInterval);
    ringtoneInterval = null;
  }
  if (ringtoneAudio) {
    ringtoneAudio.pause();
    ringtoneAudio = null;
  }
};

export type CallStatus =
  | 'idle'
  | 'calling'
  | 'ringing'
  | 'connecting'
  | 'connected'
  | 'ended'
  | 'error';

export interface ActiveCall {
  call: MatrixCall;
  roomId: string;
  callType: CallType;
  direction: CallDirection;
  status: CallStatus;
  remoteName?: string;
  remoteAvatarUrl?: string;
  localStream?: MediaStream;
  remoteStream?: MediaStream;
  isMuted: boolean;
  isVideoMuted: boolean;
  callDuration: number;
}

export function useCall() {
  const mx = useMatrixClient();
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [incomingCall, setIncomingCall] = useState<MatrixCall | null>(null);

  // ASPHALON: Track if the call was ever connected (for missed call detection)
  const wasConnectedRef = useRef(false);
  const callStartTimeRef = useRef<number | null>(null);
  const callerCancelledRef = useRef(false); // True if caller hung up before connecting

  // Map call state to our simplified status
  const mapCallState = useCallback((state: CallState): CallStatus => {
    switch (state) {
      case CallState.Fledgling:
      case CallState.WaitLocalMedia:
      case CallState.CreateOffer:
        return 'calling';
      case CallState.InviteSent:
      case CallState.Ringing:
        return 'ringing';
      case CallState.CreateAnswer:
      case CallState.Connecting:
        return 'connecting';
      case CallState.Connected:
        return 'connected';
      case CallState.Ended:
        return 'ended';
      default:
        return 'idle';
    }
  }, []);

  // Get room member info
  const getRoomMemberInfo = useCallback((roomId: string) => {
    const room = mx.getRoom(roomId);
    if (!room) return { name: 'Unknown', avatarUrl: undefined };

    const members = room.getJoinedMembers().filter((m: { userId: string }) => m.userId !== mx.getUserId());
    if (members.length === 0) return { name: room.name || 'Unknown', avatarUrl: undefined };

    const member = members[0];
    const avatarUrl = member.getAvatarUrl(mx.baseUrl, 96, 96, 'crop', false, false);
    return {
      name: member.name || member.userId,
      avatarUrl: avatarUrl || undefined,
    };
  }, [mx]);

  // ASPHALON: Send call-related messages to the room
  const sendCallMessage = useCallback(async (roomId: string, messageText: string) => {
    try {
      await mx.sendMessage(roomId, {
        msgtype: 'm.text',
        body: messageText,
      });
    } catch (err) {
      console.error('Failed to send call message:', err);
    }
  }, [mx]);

  // Setup call event listeners
  const setupCallListeners = useCallback((call: MatrixCall, roomId: string, callType: CallType, direction: CallDirection) => {
    const memberInfo = getRoomMemberInfo(roomId);

    // ASPHALON: Reset connection tracking for this call
    wasConnectedRef.current = false;
    callStartTimeRef.current = null;
    callerCancelledRef.current = false;

    // Initialize active call
    setActiveCall({
      call,
      roomId,
      callType,
      direction,
      status: mapCallState(call.state),
      remoteName: memberInfo.name,
      remoteAvatarUrl: memberInfo.avatarUrl,
      isMuted: false,
      isVideoMuted: callType === CallType.Voice,
      callDuration: 0,
    });

    // Track call duration
    let durationInterval: ReturnType<typeof setInterval> | null = null;
    const callTypeLabel = callType === CallType.Video ? 'Video call' : 'Voice call';

    // State change handler
    const onStateChange = (state: CallState) => {
      console.log('ASPHALON: Call state changed to:', state);
      setActiveCall(prev => prev ? { ...prev, status: mapCallState(state) } : null);

      // Start duration timer when connected
      if (state === CallState.Connected) {
        // ASPHALON: Mark that this call was connected
        wasConnectedRef.current = true;
        callStartTimeRef.current = Date.now();

        if (!durationInterval) {
          durationInterval = setInterval(() => {
            setActiveCall(prev => prev ? {
              ...prev,
              callDuration: Math.floor((Date.now() - (callStartTimeRef.current || Date.now())) / 1000)
            } : null);
          }, 1000);
        }
      }

      if (state === CallState.Ended) {
        if (durationInterval) {
          clearInterval(durationInterval);
          durationInterval = null;
        }

        // ASPHALON: Send call message - ONLY the caller sends to avoid duplicates
        if (direction === CallDirection.Outbound) {
          console.log('ASPHALON: Call ended - wasConnected:', wasConnectedRef.current, 'callerCancelled:', callerCancelledRef.current, 'startTime:', callStartTimeRef.current);

          if (wasConnectedRef.current && callStartTimeRef.current) {
            // Call was connected - send call ended message with duration
            const duration = Math.floor((Date.now() - callStartTimeRef.current) / 1000);
            const durationStr = formatDuration(duration);
            console.log('ASPHALON: Sending call ended message with duration:', durationStr);
            sendCallMessage(roomId, `📞 ${callTypeLabel} ended • ${durationStr}`);
          } else if (callerCancelledRef.current) {
            // ASPHALON: Caller hung up before connection - this is a "missed call" (caller gave up)
            console.log('ASPHALON: Sending missed call message (caller cancelled)');
            sendCallMessage(roomId, `📞 Missed ${callTypeLabel.toLowerCase()}`);
          } else {
            // ASPHALON: Recipient declined the call
            console.log('ASPHALON: Sending declined call message');
            sendCallMessage(roomId, `📞 ${callTypeLabel} declined`);
          }
        }

        // Reset tracking refs
        wasConnectedRef.current = false;
        callStartTimeRef.current = null;
        callerCancelledRef.current = false;

        // Clear call after delay
        setTimeout(() => {
          setActiveCall(null);
          setIncomingCall(null);
        }, 2000);
      }
    };

    // Feeds changed handler (for media streams)
    const onFeedsChanged = () => {
      const localFeed = call.localUsermediaFeed;
      const remoteFeed = call.remoteUsermediaFeed;

      setActiveCall(prev => prev ? {
        ...prev,
        localStream: localFeed?.stream,
        remoteStream: remoteFeed?.stream,
      } : null);
    };

    // Error handler
    const onError = (err: any) => {
      console.error('ASPHALON: Call error:', err);
      setActiveCall(prev => prev ? { ...prev, status: 'error' } : null);
      if (durationInterval) {
        clearInterval(durationInterval);
      }
      // ASPHALON: Show error to user
      const errorCode = err?.code || err?.name || 'unknown';
      if (errorCode === CallErrorCode.NoUserMedia) {
        toast.error('Could not access camera/microphone. Please check your permissions.');
      } else if (errorCode === CallErrorCode.IceFailed) {
        toast.error('Connection failed. The other user may not be online or there may be a network issue.');
      } else if (errorCode === CallErrorCode.UserHangup) {
        // User hung up, no alert needed
      } else {
        console.log('Call ended with error:', errorCode);
      }
    };

    // Hangup handler
    const onHangup = () => {
      console.log('ASPHALON: Call hangup event');
      if (durationInterval) {
        clearInterval(durationInterval);
      }
      setTimeout(() => {
        setActiveCall(null);
        setIncomingCall(null);
      }, 2000);
    };

    // Use addListener/removeListener which are always available on EventEmitter
    (call as any).addListener(CallEvent.State, onStateChange);
    (call as any).addListener(CallEvent.FeedsChanged, onFeedsChanged);
    (call as any).addListener(CallEvent.Error, onError);
    (call as any).addListener(CallEvent.Hangup, onHangup);

    return () => {
      (call as any).removeListener(CallEvent.State, onStateChange);
      (call as any).removeListener(CallEvent.FeedsChanged, onFeedsChanged);
      (call as any).removeListener(CallEvent.Error, onError);
      (call as any).removeListener(CallEvent.Hangup, onHangup);
      if (durationInterval) {
        clearInterval(durationInterval);
      }
    };
  }, [mapCallState, getRoomMemberInfo, sendCallMessage]);

  // Place a voice call
  const placeVoiceCall = useCallback(async (roomId: string) => {
    if (activeCall) {
      console.warn('A call is already active');
      return;
    }

    try {
      const room = mx.getRoom(roomId);
      if (!room) {
        console.error('Room not found:', roomId);
        toast.error('Could not find the chat to place a call.');
        return;
      }

      const call = mx.createCall(roomId);
      if (!call) {
        console.error('Failed to create call - WebRTC may not be supported');
        toast.error('Calling is not supported on this browser. Please try Chrome or Firefox.');
        return;
      }

      console.log('ASPHALON: Placing voice call to', roomId);
      setupCallListeners(call, roomId, CallType.Voice, CallDirection.Outbound);
      await call.placeVoiceCall();
    } catch (err: any) {
      console.error('Failed to place voice call:', err);
      if (err.name === 'NotAllowedError') {
        toast.error('Microphone access denied. Please allow microphone access in your browser settings.');
      } else if (err.name === 'NotFoundError') {
        toast.error('No microphone found. Please connect a microphone and try again.');
      } else {
        toast.error('Failed to start call. Please check your microphone permissions and try again.');
      }
      setActiveCall(null);
    }
  }, [mx, activeCall, setupCallListeners]);

  // Place a video call
  const placeVideoCall = useCallback(async (roomId: string) => {
    if (activeCall) {
      console.warn('A call is already active');
      return;
    }

    try {
      const room = mx.getRoom(roomId);
      if (!room) {
        console.error('Room not found:', roomId);
        toast.error('Could not find the chat to place a call.');
        return;
      }

      const call = mx.createCall(roomId);
      if (!call) {
        console.error('Failed to create call - WebRTC may not be supported');
        toast.error('Calling is not supported on this browser. Please try Chrome or Firefox.');
        return;
      }

      console.log('ASPHALON: Placing video call to', roomId);
      setupCallListeners(call, roomId, CallType.Video, CallDirection.Outbound);
      await call.placeVideoCall();
    } catch (err: any) {
      console.error('Failed to place video call:', err);
      if (err.name === 'NotAllowedError') {
        toast.error('Camera/microphone access denied. Please allow access in your browser settings.');
      } else if (err.name === 'NotFoundError') {
        toast.error('No camera or microphone found. Please connect these devices and try again.');
      } else {
        toast.error('Failed to start call. Please check your camera/microphone permissions and try again.');
      }
      setActiveCall(null);
    }
  }, [mx, activeCall, setupCallListeners]);

  // Answer incoming call
  const answerCall = useCallback(async (video: boolean = false) => {
    if (!incomingCall) {
      console.warn('No incoming call to answer');
      return;
    }

    // Stop ringtone when answering
    stopRingtone();

    try {
      const callType = video ? CallType.Video : CallType.Voice;
      setupCallListeners(incomingCall, incomingCall.roomId, callType, CallDirection.Inbound);
      await incomingCall.answer(true, video);
      setIncomingCall(null);
    } catch (err: any) {
      console.error('Failed to answer call:', err);
      if (err.name === 'NotAllowedError') {
        toast.error('Microphone access denied. Please allow microphone access to answer calls.');
      } else if (err.name === 'NotFoundError') {
        toast.error('No microphone found. Please connect a microphone to answer calls.');
      } else {
        toast.error('Failed to answer call. Please check your microphone permissions.');
      }
      setActiveCall(null);
      setIncomingCall(null);
    }
  }, [incomingCall, setupCallListeners]);

  // Reject incoming call
  const rejectCall = useCallback(() => {
    if (!incomingCall) return;

    // Stop ringtone when rejecting
    stopRingtone();

    try {
      const callState = incomingCall.state;
      if (callState === CallState.Ringing || callState === CallState.Fledgling) {
        incomingCall.reject();
      } else {
        console.log('Call not in ringing state, just clearing:', callState);
      }
    } catch (err) {
      console.warn('Error rejecting call:', err);
    }
    setIncomingCall(null);
  }, [incomingCall]);

  // Hang up current call
  const hangupCall = useCallback(() => {
    if (!activeCall) return;
    // ASPHALON: If caller hangs up before connected, mark as cancelled (not missed)
    if (!wasConnectedRef.current && activeCall.direction === CallDirection.Outbound) {
      callerCancelledRef.current = true;
    }
    activeCall.call.hangup(CallErrorCode.UserHangup, false);
  }, [activeCall]);

  // Toggle microphone mute
  const toggleMute = useCallback(async () => {
    if (!activeCall) return;
    const newMuted = !activeCall.isMuted;
    await activeCall.call.setMicrophoneMuted(newMuted);
    setActiveCall(prev => prev ? { ...prev, isMuted: newMuted } : null);
  }, [activeCall]);

  // Toggle video mute
  const toggleVideo = useCallback(async () => {
    if (!activeCall) return;
    const newMuted = !activeCall.isVideoMuted;
    await activeCall.call.setLocalVideoMuted(newMuted);
    setActiveCall(prev => prev ? { ...prev, isVideoMuted: newMuted } : null);
  }, [activeCall]);

  // Listen for incoming calls
  useEffect(() => {
    const onIncomingCall = (call: MatrixCall) => {
      if (activeCall) {
        // Already in a call, reject the new one
        try {
          call.reject();
        } catch (err) {
          console.warn('Error rejecting call:', err);
        }
        return;
      }

      console.log('ASPHALON: Incoming call received');

      // Start ringtone
      startRingtone();

      // Listen for when the caller hangs up before we answer
      const onCallEnded = () => {
        console.log('ASPHALON: Incoming call ended');
        stopRingtone();
        setIncomingCall(null);
      };

      (call as any).addListener(CallEvent.Hangup, onCallEnded);
      (call as any).addListener(CallEvent.State, (state: CallState) => {
        if (state === CallState.Ended) {
          onCallEnded();
        }
      });

      setIncomingCall(call);
    };

    try {
      (mx as any).on(CallEventHandlerEvent.Incoming, onIncomingCall);
    } catch (err) {
      console.warn('Failed to set up call event handler:', err);
    }

    return () => {
      stopRingtone();
      try {
        (mx as any).off(CallEventHandlerEvent.Incoming, onIncomingCall);
      } catch (err) {
        // Ignore cleanup errors
      }
    };
  }, [mx, activeCall]);

  // Clean up ringtone when incoming call changes
  useEffect(() => {
    if (!incomingCall) {
      stopRingtone();
    }
  }, [incomingCall]);

  return {
    activeCall,
    incomingCall,
    placeVoiceCall,
    placeVideoCall,
    answerCall,
    rejectCall,
    hangupCall,
    toggleMute,
    toggleVideo,
  };
}

// Format call duration as mm:ss
export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
