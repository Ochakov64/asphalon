import React, { createContext, useContext, ReactNode } from 'react';
import { CallType } from 'matrix-js-sdk/lib/webrtc/call';
import { useCall, ActiveCall } from '../hooks/useCall';
import { MatrixCall } from 'matrix-js-sdk/lib/webrtc/call';
import { CallView, IncomingCallNotification } from '../components/call/CallView';

interface CallContextValue {
  activeCall: ActiveCall | null;
  incomingCall: MatrixCall | null;
  placeVoiceCall: (roomId: string) => Promise<void>;
  placeVideoCall: (roomId: string) => Promise<void>;
  answerCall: (video?: boolean) => Promise<void>;
  rejectCall: () => void;
  hangupCall: () => void;
  toggleMute: () => Promise<void>;
  toggleVideo: () => Promise<void>;
}

const CallContext = createContext<CallContextValue | null>(null);

export function useCallContext(): CallContextValue {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCallContext must be used within a CallProvider');
  }
  return context;
}

type CallProviderProps = {
  children: ReactNode;
};

export function CallProvider({ children }: CallProviderProps) {
  const callState = useCall();

  // Get caller info for incoming call
  const getCallerInfo = () => {
    if (!callState.incomingCall) return { name: 'Unknown', avatar: undefined };

    const member = callState.incomingCall.getOpponentMember();
    return {
      name: member?.name || member?.userId || 'Unknown',
      avatar: member?.getAvatarUrl('', 96, 96, 'crop', false, false) || undefined,
    };
  };

  const callerInfo = callState.incomingCall ? getCallerInfo() : null;

  return (
    <CallContext.Provider value={callState}>
        {children}

        {/* Active call UI */}
        {callState.activeCall && (
          <CallView
            activeCall={callState.activeCall}
            onHangup={callState.hangupCall}
            onToggleMute={callState.toggleMute}
            onToggleVideo={callState.toggleVideo}
          />
        )}

        {/* Incoming call notification */}
        {callState.incomingCall && !callState.activeCall && callerInfo && (
          <IncomingCallNotification
            callerName={callerInfo.name}
            callerAvatar={callerInfo.avatar}
            isVideo={callState.incomingCall.type === CallType.Video}
            onAnswer={callState.answerCall}
            onReject={callState.rejectCall}
          />
        )}
    </CallContext.Provider>
  );
}
