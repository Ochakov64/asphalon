import React, { useEffect, useRef } from 'react';
import { CallType, CallDirection } from 'matrix-js-sdk/lib/webrtc/call';
import { ActiveCall, formatDuration } from '../../hooks/useCall';
import { CallIcon, VideoCallIcon } from '../../svg';

type CallViewProps = {
  activeCall: ActiveCall;
  onHangup: () => void;
  onToggleMute: () => void;
  onToggleVideo: () => void;
};

export function CallView({
  activeCall,
  onHangup,
  onToggleMute,
  onToggleVideo,
}: CallViewProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const isVideo = activeCall.callType === CallType.Video;
  const isConnected = activeCall.status === 'connected';
  const isCalling = activeCall.status === 'calling' || activeCall.status === 'ringing';

  // Attach local video stream
  useEffect(() => {
    if (localVideoRef.current && activeCall.localStream) {
      localVideoRef.current.srcObject = activeCall.localStream;
    }
  }, [activeCall.localStream]);

  // Attach remote video stream
  useEffect(() => {
    if (remoteVideoRef.current && activeCall.remoteStream) {
      remoteVideoRef.current.srcObject = activeCall.remoteStream;
    }
  }, [activeCall.remoteStream]);

  // Attach remote audio for voice calls
  useEffect(() => {
    if (!isVideo && activeCall.remoteStream) {
      const audio = new Audio();
      audio.srcObject = activeCall.remoteStream;
      audio.play().catch(console.error);
      return () => {
        audio.pause();
        audio.srcObject = null;
      };
    }
  }, [isVideo, activeCall.remoteStream]);

  const getStatusText = () => {
    switch (activeCall.status) {
      case 'calling':
        return activeCall.direction === CallDirection.Outbound ? 'Calling...' : 'Incoming call...';
      case 'ringing':
        return 'Ringing...';
      case 'connecting':
        return 'Connecting...';
      case 'connected':
        return formatDuration(activeCall.callDuration);
      case 'ended':
        return 'Call ended';
      case 'error':
        return 'Call failed';
      default:
        return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-dark_bg_1 flex flex-col">
      {/* Video area */}
      {isVideo ? (
        <div className="flex-1 relative bg-black">
          {/* Remote video (full screen) */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />

          {/* Local video (picture-in-picture) */}
          <div className="absolute top-4 right-4 w-32 h-24 rounded-lg overflow-hidden shadow-lg">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${activeCall.isVideoMuted ? 'hidden' : ''}`}
            />
            {activeCall.isVideoMuted && (
              <div className="w-full h-full bg-dark_bg_3 flex items-center justify-center">
                <span className="text-dark_text_2 text-xs">Camera off</span>
              </div>
            )}
          </div>

          {/* Overlay for connecting state */}
          {!isConnected && (
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center">
              {/* Avatar */}
              <div className="w-24 h-24 rounded-full bg-dark_bg_5 flex items-center justify-center mb-4 overflow-hidden">
                {activeCall.remoteAvatarUrl ? (
                  <img
                    src={activeCall.remoteAvatarUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl text-white font-bold">
                    {activeCall.remoteName?.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              {/* Name */}
              <h2 className="text-white text-xl font-semibold mb-2">
                {activeCall.remoteName}
              </h2>
              {/* Status */}
              <p className="text-dark_text_2">{getStatusText()}</p>
            </div>
          )}
        </div>
      ) : (
        /* Voice call UI */
        <div className="flex-1 flex flex-col items-center justify-center bg-gradient-to-b from-dark_bg_2 to-dark_bg_1">
          {/* Avatar */}
          <div className="relative mb-6">
            <div className="w-32 h-32 rounded-full bg-dark_bg_5 flex items-center justify-center overflow-hidden ring-4 ring-green_1/20">
              {activeCall.remoteAvatarUrl ? (
                <img
                  src={activeCall.remoteAvatarUrl}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-5xl text-white font-bold">
                  {activeCall.remoteName?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          </div>

          {/* Name */}
          <h2 className="text-white text-2xl font-semibold mb-2">
            {activeCall.remoteName}
          </h2>

          {/* Status */}
          <p className="text-dark_text_2 text-lg">{getStatusText()}</p>

          {/* Pulse animation for calling state */}
          {isCalling && (
            <div className="mt-8">
              <div className="w-4 h-4 rounded-full bg-green_1 animate-ping" />
            </div>
          )}
        </div>
      )}

      {/* Call controls */}
      <div className="h-24 bg-dark_bg_2 flex items-center justify-center gap-8 px-6">
        {/* Mute button */}
        <button
          onClick={onToggleMute}
          className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
            activeCall.isMuted
              ? 'bg-red-500 text-white'
              : 'bg-dark_bg_4 text-white hover:bg-dark_bg_5'
          }`}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
            {activeCall.isMuted ? (
              // Mic off icon
              <path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z" />
            ) : (
              // Mic on icon
              <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" />
            )}
          </svg>
        </button>

        {/* Video toggle (only for video calls) */}
        {isVideo && (
          <button
            onClick={onToggleVideo}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
              activeCall.isVideoMuted
                ? 'bg-red-500 text-white'
                : 'bg-dark_bg_4 text-white hover:bg-dark_bg_5'
            }`}
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
              {activeCall.isVideoMuted ? (
                // Camera off icon
                <path d="M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.54-.18L19.73 21 21 19.73 3.27 2z" />
              ) : (
                // Camera on icon
                <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
              )}
            </svg>
          </button>
        )}

        {/* Hang up button */}
        <button
          onClick={onHangup}
          className="w-16 h-16 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-colors"
        >
          <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
            <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z" />
          </svg>
        </button>
      </div>

    </div>
  );
}

// Incoming call notification
type IncomingCallProps = {
  callerName?: string;
  callerAvatar?: string;
  isVideo: boolean;
  onAnswer: (video: boolean) => void;
  onReject: () => void;
};

export function IncomingCallNotification({
  callerName,
  callerAvatar,
  isVideo,
  onAnswer,
  onReject,
}: IncomingCallProps) {
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-80 bg-dark_bg_2 rounded-xl shadow-2xl p-4 animate-slideDown">
      <div className="flex items-center gap-3 mb-4">
        {/* Avatar */}
        <div className="w-12 h-12 rounded-full bg-dark_bg_5 flex items-center justify-center overflow-hidden">
          {callerAvatar ? (
            <img src={callerAvatar} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-xl text-white font-bold">
              {callerName?.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        {/* Info */}
        <div className="flex-1">
          <h3 className="text-white font-semibold">{callerName}</h3>
          <p className="text-dark_text_2 text-sm">
            Incoming {isVideo ? 'video' : 'voice'} call
          </p>
        </div>
        {/* Call type icon */}
        <div className="w-8 h-8 rounded-full bg-green_1 flex items-center justify-center animate-pulse">
          {isVideo ? (
            <VideoCallIcon className="w-4 h-4" />
          ) : (
            <CallIcon className="w-4 h-4" />
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 justify-center">
        {/* Reject */}
        <button
          onClick={onReject}
          className="flex-1 py-2 rounded-lg bg-red-500 text-white font-medium hover:bg-red-600 transition-colors text-center"
        >
          Decline
        </button>
        {/* Answer */}
        <button
          onClick={() => onAnswer(isVideo)}
          className="flex-1 py-2 rounded-lg bg-green_1 text-white font-medium hover:bg-green_2 transition-colors text-center"
        >
          Answer
        </button>
      </div>
    </div>
  );
}
