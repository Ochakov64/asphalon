import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ImageBackground,
  ActivityIndicator,
} from 'react-native';
import { MessageDisplay } from '@asphalon/shared';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { useMessages, useTypingStatus, useScrollback, useSendReadReceipt } from '../../adapters/hooks';
import { useTheme } from '../../../hooks/useTheme';
import { colors } from '../../theme/colors';
import Message from './Message';
import Typing from './Typing';

type ChatMessagesProps = {
  roomId: string;
  isGroup: boolean;
  onReplyMessage?: (msg: MessageDisplay) => void;
  onEditMessage?: (msg: MessageDisplay) => void;
};

export default function ChatMessages({ roomId, isGroup, onReplyMessage, onEditMessage }: ChatMessagesProps) {
  const mx = useMatrixClient();
  const allMessages = useMessages(roomId);
  const isTyping = useTypingStatus(roomId);
  const scrollback = useScrollback();
  const sendReadReceipt = useSendReadReceipt();
  const { theme } = useTheme();
  const flatListRef = useRef<FlatList>(null);
  const userId = mx?.getUserId() ?? null;
  const [loading, setLoading] = React.useState(false);
  const hasScrolled = useRef(false);

  const normalMessages = allMessages;

  useEffect(() => {
    if (normalMessages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      // Send read receipt for the last message
      const lastMsg = normalMessages[normalMessages.length - 1];
      if (lastMsg && lastMsg.sender._id !== userId) {
        sendReadReceipt(roomId, lastMsg._id);
      }
    }
  }, [normalMessages, isTyping, roomId, userId, sendReadReceipt]);

  const handleScroll = (event: any) => {
    const { contentOffset } = event.nativeEvent;
    if (!hasScrolled.current) { hasScrolled.current = true; return; }
    if (contentOffset.y < 50 && allMessages.length > 0 && !loading) {
      setLoading(true);
      scrollback(roomId).then(() => setLoading(false)).catch(() => setLoading(false));
    }
  };

  const renderMessage = ({ item }: { item: MessageDisplay }) => (
    <Message
      message={item}
      isMe={userId === item.sender._id}
      isGroup={isGroup}
      onReply={onReplyMessage}
      onEdit={onEditMessage}
    />
  );

  const chatList = (
    <FlatList
      ref={flatListRef}
      data={normalMessages}
      keyExtractor={(item) => (item as any)._txnId ? `txn-${(item as any)._txnId}` : item._id}
      renderItem={renderMessage}
      onEndReachedThreshold={0.5}
      onScroll={handleScroll}
      scrollEventThrottle={400}
      inverted={false}
      ListHeaderComponent={
        <>
          {loading && (
            <ActivityIndicator color={colors.dark_text_2} size="small" style={{ marginVertical: 8 }} />
          )}
        </>
      }
      ListFooterComponent={isTyping ? <Typing /> : null}
    />
  );

  if (theme.bgImage) {
    return (
      <ImageBackground
        source={{ uri: theme.bgImage }}
        style={[styles.container, { backgroundColor: theme.chatBg }]}
        imageStyle={{ opacity: 0.3 }}
      >
        {chatList}
      </ImageBackground>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.chatBg }]}>
      {chatList}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0F1A' },
});
