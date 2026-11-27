import React, { Component, ErrorInfo, ReactNode, useEffect } from 'react';
import { useActiveConversation } from '../../adapters/hooks';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { markAsRead } from '../../../utils/notifications';
import ChatHeader from './header/ChatHeader';
import ChatMessages from './messages/ChatMessages';
import ChatActions from './actions/ChatActions';
import WhatsappHome from './welcome/WhatsappHome';

// Error boundary to catch rendering errors
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ChatErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ChatContainer Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-4 text-center dark:text-dark_text_1">
          <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
          <p className="text-sm mb-4 dark:text-dark_text_2">
            {this.state.error?.message || 'Unknown error'}
          </p>
          <pre className="text-xs bg-dark_bg_2 p-2 rounded max-w-md overflow-auto">
            {this.state.error?.stack?.slice(0, 500)}
          </pre>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-green_1 text-white rounded"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

type ChatContainerProps = {
  selectedRoomId?: string;
};

function ChatContainerInner({ selectedRoomId }: ChatContainerProps) {
  const mx = useMatrixClient();
  const conversation = useActiveConversation(selectedRoomId);

  // ASPHALON: Mark messages as read when entering a chat
  useEffect(() => {
    if (!selectedRoomId) return;

    // Mark as read immediately when opening the chat
    markAsRead(mx, selectedRoomId, false);

    // Also mark as read periodically while viewing (to catch new messages)
    const interval = setInterval(() => {
      markAsRead(mx, selectedRoomId, false);
    }, 2000);

    return () => clearInterval(interval);
  }, [mx, selectedRoomId]);

  if (!selectedRoomId || !conversation) {
    return <WhatsappHome />;
  }

  return (
    <div className="relative w-full h-full border-l dark:border-l-dark_border_2 md:border-l select-none overflow-hidden flex flex-col">
      {/* ASPHALON: Flex column layout for proper mobile height handling */}
      <ChatHeader conversation={conversation} />
      <div className="flex-1 overflow-hidden">
        <ChatMessages roomId={selectedRoomId} isGroup={conversation.isGroup} />
      </div>
      <ChatActions roomId={selectedRoomId} />
    </div>
  );
}

export default function ChatContainer({ selectedRoomId }: ChatContainerProps) {
  return (
    <ChatErrorBoundary>
      <ChatContainerInner selectedRoomId={selectedRoomId} />
    </ChatErrorBoundary>
  );
}
