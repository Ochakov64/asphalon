import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useAtomValue } from 'jotai';
import { EmojiIcon, SendIcon, AttachmentIcon, MicrophoneIcon, CloseIcon, PhotoIcon, DocumentIcon } from '../../../svg';
import { useSendMessage, useSendFile, useSendTyping } from '../../../adapters/hooks';
import { EmojiBoard, EmojiBoardTab } from '../../../../components/emoji-board';
import { useImagePackRooms } from '../../../../hooks/useImagePackRooms';
import { roomToParentsAtom } from '../../../../state/room/roomToParents';
import { useToast } from '../../Toast';
import { useTranslation } from '../../../i18n/useTranslation';

type ChatActionsProps = {
  roomId: string;
};

export default function ChatActions({ roomId }: ChatActionsProps) {
  const [message, setMessage] = useState('');
  const sendMessage = useSendMessage();
  const sendFile = useSendFile();
  const sendTyping = useSendTyping();
  const { showError } = useToast();
  const { t } = useTranslation();
  const textRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [showAttachments, setShowAttachments] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojiPickerRef = useRef<HTMLDivElement>(null);

  // ASPHALON: Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ASPHALON: Get image pack rooms for custom emojis
  const roomToParents = useAtomValue(roomToParentsAtom);
  const imagePackRooms = useImagePackRooms(roomId, roomToParents);

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmojiPicker]);

  // ASPHALON: Handle emoji selection
  const handleEmojiSelect = useCallback((unicode: string) => {
    setMessage(prev => prev + unicode);
    textRef.current?.focus();
  }, []);

  const handleCustomEmojiSelect = useCallback((mxc: string, shortcode: string) => {
    // For custom emojis, insert the shortcode
    setMessage(prev => prev + `:${shortcode}:`);
    textRef.current?.focus();
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!message.trim()) return;
      await sendMessage(roomId, message);
      setMessage('');
      textRef.current?.focus();
    },
    [message, roomId, sendMessage]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setMessage(e.target.value);
      sendTyping(roomId);
    },
    [roomId, sendTyping]
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      setShowAttachments(false);

      for (let i = 0; i < files.length; i++) {
        try {
          await sendFile(roomId, files[i]);
        } catch (err) {
          console.error('Failed to send file:', files[i].name, err);
          showError(`${t('error.fileSendFailed')} ${files[i].name}. ${(err as Error)?.message || ''}`.trim());
        }
      }
      e.target.value = '';
    },
    [roomId, sendFile, showError]
  );

  // ASPHALON: Start voice recording
  const startRecording = useCallback(async () => {
    try {
      // ASPHALON: Check if MediaRecorder is available (Safari iOS 14.3+, all major browsers)
      if (typeof MediaRecorder === 'undefined') {
        showError(t('error.noMediaRecorder'));
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        }
      });
      // ASPHALON: Determine best supported MIME type with better Safari/iOS support
      // Safari on iOS only supports certain formats
      const mimeTypes = [
        'audio/mp4',           // Safari prefers this
        'audio/aac',           // Safari fallback
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/ogg',
        '',                    // Empty string = let browser choose default
      ];

      let mimeType = '';
      for (const type of mimeTypes) {
        if (type === '' || MediaRecorder.isTypeSupported(type)) {
          mimeType = type;
          break;
        }
      }

      // Create MediaRecorder with options if MIME type is specified
      const mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());

        // Check if we have any audio data
        if (audioChunksRef.current.length === 0) {
          showError(t('error.noAudioRecorded'));
          setIsRecording(false);
          setRecordingTime(0);
          if (recordingTimerRef.current) {
            clearInterval(recordingTimerRef.current);
            recordingTimerRef.current = null;
          }
          return;
        }

        // ASPHALON: Get the actual MIME type from the recorder (may differ from requested)
        const actualMimeType = mediaRecorder.mimeType || 'audio/webm';
        const baseMimeType = actualMimeType.split(';')[0];

        // Determine extension based on MIME type
        let extension = 'webm';
        if (baseMimeType.includes('mp4') || baseMimeType.includes('aac') || baseMimeType.includes('m4a')) {
          extension = 'm4a';
        } else if (baseMimeType.includes('ogg')) {
          extension = 'ogg';
        } else if (baseMimeType.includes('wav')) {
          extension = 'wav';
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: baseMimeType });

        // ASPHALON: Check if blob is too small (likely failed recording)
        if (audioBlob.size < 1000) {
          showError(t('error.recordingFailed'));
          setIsRecording(false);
          setRecordingTime(0);
          if (recordingTimerRef.current) {
            clearInterval(recordingTimerRef.current);
            recordingTimerRef.current = null;
          }
          return;
        }

        const audioFile = new File([audioBlob], `voice-message.${extension}`, { type: baseMimeType });

        // Send the audio file
        try {
          await sendFile(roomId, audioFile);
        } catch (err: any) {
          showError(`${t('error.voiceSendFailed')} ${err?.message || ''}`.trim());
        }

        // Reset state
        setIsRecording(false);
        setRecordingTime(0);
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
      };

      mediaRecorder.onerror = () => {
        stream.getTracks().forEach(track => track.stop());
        showError(t('error.recordingError'));
        setIsRecording(false);
        setRecordingTime(0);
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
      };

      mediaRecorderRef.current = mediaRecorder;

      // ASPHALON: Use larger timeslice for better compatibility (1 second)
      // Some browsers have issues with small timeslices
      mediaRecorder.start(1000);
      setIsRecording(true);

      // Start timer
      const startTime = Date.now();
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);

    } catch (err: any) {
      if (err.name === 'NotAllowedError') {
        showError(t('error.micDenied'));
      } else if (err.name === 'NotFoundError') {
        showError(t('error.noMic'));
      } else if (err.name === 'NotSupportedError') {
        showError(t('error.recordingNotSupported'));
      } else {
        showError(`Failed to start recording: ${err.message || 'Unknown error'}`);
      }
    }
  }, [roomId, sendFile, showError]);

  // ASPHALON: Stop recording and send
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  // ASPHALON: Cancel recording
  const cancelRecording = useCallback(() => {
    if (mediaRecorderRef.current) {
      // Stop without triggering onstop handler's send logic
      const recorder = mediaRecorderRef.current;
      recorder.ondataavailable = null;
      recorder.onstop = null;
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      // Stop all tracks
      recorder.stream?.getTracks().forEach(track => track.stop());
    }
    setIsRecording(false);
    setRecordingTime(0);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    audioChunksRef.current = [];
  }, []);

  // Format recording time as mm:ss
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  return (
    <form
      onSubmit={handleSubmit}
      className="relative dark:bg-dark_bg_2 bg-white h-[62px] min-h-[62px] w-full flex items-center py-2 px-4 select-none flex-shrink-0 border-t dark:border-t-dark_border_1/20 border-t-gray-50"
    >
      <div className="w-full flex items-center gap-x-2">
        {/* Emoji + Attachment buttons */}
        <ul className="flex gap-x-1">
          <li className="relative" ref={emojiPickerRef}>
            <button
              type="button"
              className="btn"
              title={t('actions.emoji')}
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            >
              <EmojiIcon className="dark:fill-dark_svg_1 fill-gray-500" />
            </button>
            {/* ASPHALON: Emoji picker popup - responsive width for mobile */}
            {showEmojiPicker && (
              <div className="fixed md:absolute bottom-20 md:bottom-14 left-2 md:left-0 right-2 md:right-auto z-50 bg-dark_bg_1 rounded-xl shadow-dropdown border dark:border-white/5 border-black/5 overflow-hidden animate-scaleIn origin-bottom-left"
                style={{ maxWidth: '350px', height: '350px' }}
              >
                <EmojiBoard
                  tab={EmojiBoardTab.Emoji}
                  imagePackRooms={imagePackRooms}
                  requestClose={() => setShowEmojiPicker(false)}
                  onEmojiSelect={handleEmojiSelect}
                  onCustomEmojiSelect={handleCustomEmojiSelect}
                  returnFocusOnDeactivate={false}
                />
              </div>
            )}
          </li>
          <li className="relative">
            <button
              type="button"
              className="btn"
              title={t('actions.attachFile')}
              onClick={() => setShowAttachments(!showAttachments)}
            >
              <AttachmentIcon className="dark:fill-dark_svg_1 fill-gray-500" />
            </button>
            {showAttachments && (
              <div className="absolute bottom-14 left-0 z-50 dark:bg-dark_bg_2 bg-white rounded-xl shadow-dropdown dark:shadow-dropdown shadow-dropdown-light py-1.5 w-48 animate-dropdownIn origin-bottom-left border dark:border-white/5 border-black/5 backdrop-blur-sm">
                <button
                  type="button"
                  className="w-full text-left px-4 py-2.5 text-sm dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 transition-colors duration-150 flex items-center gap-3"
                  onClick={() => {
                    fileRef.current?.setAttribute('accept', 'image/*,video/*');
                    fileRef.current?.click();
                  }}
                >
                  <PhotoIcon className="dark:fill-dark_svg_1 fill-gray-500 w-5 h-5" />
                  {t('actions.photoVideo')}
                </button>
                <button
                  type="button"
                  className="w-full text-left px-4 py-2.5 text-sm dark:text-dark_text_1 text-gray-700 hover:dark:bg-dark_hover_1 hover:bg-gray-50 transition-colors duration-150 flex items-center gap-3"
                  onClick={() => {
                    fileRef.current?.setAttribute('accept', '*/*');
                    fileRef.current?.click();
                  }}
                >
                  <DocumentIcon className="dark:fill-dark_svg_1 fill-gray-500 w-5 h-5" />
                  {t('actions.document')}
                </button>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              onChange={handleFileSelect}
              multiple
            />
          </li>
        </ul>
        {/* Input */}
        <div className="w-full">
          <input
            ref={textRef}
            type="text"
            className="dark:bg-dark_hover_1 bg-gray-100 dark:text-dark_text_1 text-gray-900 outline-none h-[44px] w-full flex-1 rounded-2xl pl-4 pr-3 transition-all duration-200 focus:ring-2 focus:ring-green_1/20 placeholder:text-gray-400 dark:placeholder:text-dark_text_2/60"
            placeholder={t('actions.typeMessage')}
            value={message}
            onChange={handleChange}
          />
        </div>
        {/* Send button or Microphone button */}
        <div className="transition-all duration-150">
          {message.trim() ? (
            <button type="submit" className="btn bg-green_1 hover:bg-green_2 !w-[42px] !h-[42px]" title={t('actions.sendMessage')}>
              <SendIcon className="fill-white" />
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              title={t('actions.recordVoice')}
              onClick={startRecording}
            >
              <MicrophoneIcon className="dark:fill-dark_svg_1 fill-gray-500" />
            </button>
          )}
        </div>
      </div>

      {/* ASPHALON: Recording overlay */}
      {isRecording && (
        <div className="absolute inset-0 dark:bg-dark_bg_2 bg-white flex items-center px-4 gap-x-4 z-10 animate-fadeIn">
          {/* Cancel button */}
          <button
            type="button"
            className="btn"
            title={t('actions.cancelRecording')}
            onClick={cancelRecording}
          >
            <CloseIcon className="dark:fill-red-400 fill-red-400" />
          </button>

          {/* Recording indicator */}
          <div className="flex items-center gap-x-3 flex-1">
            <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
            <span className="dark:text-dark_text_1 text-gray-700 text-sm font-medium tabular-nums">
              {formatTime(recordingTime)}
            </span>
          </div>

          {/* Send button */}
          <button
            type="button"
            className="btn bg-green_1 hover:bg-green_2 !rounded-full !p-2"
            title={t('actions.sendVoice')}
            onClick={stopRecording}
          >
            <SendIcon className="fill-white" />
          </button>
        </div>
      )}
    </form>
  );
}
