import { useCallback } from 'react';
import { useMatrixClient } from './useMatrixClient';

export function useMessageEditing(roomId: string) {
  const mx = useMatrixClient();

  const editMessage = useCallback(
    async (newContent: string, originalEventId: string) => {
      if (!mx) return;

      const eventContent = {
        msgtype: 'm.text',
        body: `* ${newContent}`,
        'm.new_content': { msgtype: 'm.text', body: newContent },
        'm.relates_to': { rel_type: 'm.replace', event_id: originalEventId },
      };
      try {
        await mx.sendMessage(roomId, eventContent as any);
      } catch {
        const token = (mx as any).getAccessToken?.();
        const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
        const txnId = Date.now();
        const res = await fetch(
          `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${txnId}`,
          { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(eventContent) }
        );
        if (!res.ok) throw new Error('HTTP ' + res.status);
      }
    },
    [mx, roomId]
  );

  const deleteMessage = useCallback(
    async (eventId: string) => {
      if (!mx) return;

      try {
        await mx.redactEvent(roomId, eventId, '', {});
      } catch {
        const token = (mx as any).getAccessToken?.();
        const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
        const txnId = Date.now();
        const res = await fetch(
          `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/redact/${encodeURIComponent(eventId)}/${txnId}`,
          { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: '{}' }
        );
        if (!res.ok) throw new Error('HTTP ' + res.status);
      }
    },
    [mx, roomId]
  );

  const isOwnMessage = useCallback(
    (event: any): boolean => {
      return event.getSender() === mx?.getUserId();
    },
    [mx]
  );

  const isEdited = useCallback((event: any): boolean => {
    return event.getContent()['m.relates_to']?.['rel_type'] === 'm.replace';
  }, []);

  return { editMessage, deleteMessage, isOwnMessage, isEdited };
}
