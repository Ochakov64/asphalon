import React, { useEffect, useRef, useCallback } from 'react';
import { useMatrixClient } from '../../../../hooks/useMatrixClient';
import { useMessages, useTypingStatus, useScrollback } from '../../../adapters/hooks';
// ASPHALON: Import from shared package
import { MessageDisplay } from '@asphalon/shared';
import Message from './Message';
import FileMessage from './FileMessage';
import Typing from './Typing';

type ChatMessagesProps = {
  roomId: string;
  isGroup: boolean;
};

export default function ChatMessages({ roomId, isGroup }: ChatMessagesProps) {
  const mx = useMatrixClient();
  const messages = useMessages(roomId);
  const isTyping = useTypingStatus(roomId);
  const scrollback = useScrollback();
  const endRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const userId = mx.getUserId();

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Load older messages on scroll to top
  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (container.scrollTop < 50) {
      scrollback(roomId);
    }
  }, [roomId, scrollback]);

  return (
    <div
      className="h-full w-full bg-[url('https://res.cloudinary.com/dmhcnhtng/image/upload/v1677358270/Untitled-1_copy_rpx8yb.jpg')]
      bg-cover bg-no-repeat overflow-hidden"
    >
      {/* ASPHALON: Use h-full and overflow-auto for flex-based layout */}
      <div
        ref={containerRef}
        className="scrollbar h-full overflow-auto py-2 px-[5%]"
        onScroll={handleScroll}
      >
        {messages.map((message: MessageDisplay) => (
          <React.Fragment key={message._id}>
            {/* File messages (images, videos, files) */}
            {message.files.length > 0 &&
              message.files.map((file, idx) => (
                <FileMessage
                  key={`${message._id}-file-${idx}`}
                  fileData={file}
                  message={message}
                  me={userId === message.sender._id}
                />
              ))}
            {/* Text message - ONLY show if there are no files (avoid showing filename as separate message) */}
            {message.files.length === 0 && message.message.length > 0 && (
              <Message
                message={message}
                me={userId === message.sender._id}
                isGroup={isGroup}
              />
            )}
          </React.Fragment>
        ))}
        {isTyping && <Typing />}
        <div className="mt-2" ref={endRef} />
      </div>
    </div>
  );
}
