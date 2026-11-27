import React, { useState, useCallback } from 'react';
import { MessageDisplay } from '@asphalon/shared';
import { View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useActiveConversation } from '../../adapters/hooks';
import { colors } from '../../theme/colors';
import ChatHeader from './ChatHeader';
import ChatMessages from './ChatMessages';
import ChatActions from './ChatActions';
import WhatsappHome from './WhatsappHome';

type ChatContainerProps = {
  selectedRoomId?: string;
};

export default function ChatContainer({ selectedRoomId }: ChatContainerProps) {
  const conversation = useActiveConversation(selectedRoomId);
  const [replyTo, setReplyTo] = useState<MessageDisplay | null>(null);
  const [editingMessage, setEditingMessage] = useState<MessageDisplay | null>(null);

  const handleReplyMessage = useCallback((msg: MessageDisplay) => {
    setReplyTo(msg);
    setEditingMessage(null);
  }, []);

  const handleEditMessage = useCallback((msg: MessageDisplay) => {
    setEditingMessage(msg);
    setReplyTo(null);
  }, []);

  if (!selectedRoomId || !conversation) {
    return <WhatsappHome />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={{ flex: 1 }}>
          <ChatHeader conversation={conversation} roomId={selectedRoomId} />

          <View style={styles.messageContainer}>
            <ChatMessages
              roomId={selectedRoomId}
              isGroup={conversation.isGroup}
              onReplyMessage={handleReplyMessage}
              onEditMessage={handleEditMessage}
            />
          </View>
          <ChatActions
            roomId={selectedRoomId}
            replyTo={replyTo}
            onClearReply={() => setReplyTo(null)}
            editingMessage={editingMessage}
            onClearEdit={() => setEditingMessage(null)}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark_bg_2 },
  keyboardView: { flex: 1 },
  messageContainer: { flex: 1, overflow: 'hidden' },
});
