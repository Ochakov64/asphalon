import { useCallback } from 'react';
import { useMatrixClient } from './useMatrixClient';

export interface ReplyTo {
  eventId: string;
  sender: string;
  content: string;
  timestamp: string;
}

export function useMessageReply(roomId: string) {
  const mx = useMatrixClient();

  const replyToMessage = useCallback(
    async (content: string, replyToEventId: string, replyToContent: string, replySender: string) => {
      if (!mx) return;

      try {
        const eventContent = {
          msgtype: 'm.text',
          body: content,
          format: 'org.matrix.custom.html',
          formatted_body: `<mx-reply><blockquote><p><a href="https://matrix.to/#/${roomId}/${replyToEventId}">In reply to</a> <a href="https://matrix.to/#/@${replySender}:matrix.example.com">${replySender}</a></p><p>${replyToContent}</p></blockquote></mx-reply>${content}`,
          'm.relates_to': {
            'm.in_reply_to': {
              event_id: replyToEventId,
            },
          },
        };

        await mx.sendMessage(roomId, eventContent);
      } catch {
        const token = (mx as any).getAccessToken?.();
        const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
        const txnId = Date.now();
        const res = await fetch(
          `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${txnId}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(eventContent),
          }
        );
        if (!res.ok) throw new Error('HTTP ' + res.status);
      }
    },
    [mx, roomId]
  );

  const getReplyTo = useCallback((event: any): ReplyTo | null => {
    const relatesTo = event.getContent()['m.relates_to'];
    if (!relatesTo?.['m.in_reply_to']) {
      return null;
    }

    return {
      eventId: relatesTo['m.in_reply_to'].event_id,
      sender: event.getSender(),
      content: event.getContent().body,
      timestamp: new Date(event.getTs()).toISOString(),
    };
  }, []);

  return { replyToMessage, getReplyTo };
}
