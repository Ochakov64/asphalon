import { useCallback } from 'react';
import { useMatrixClient } from './useMatrixClient';

export interface Reaction {
  emoji: string;
  count: number;
  userIds: string[];
  hasUserReacted: boolean;
}

export function useMessageReactions(roomId: string, eventId: string) {
  const mx = useMatrixClient();

  const addReaction = useCallback(async (emoji: string) => {
    if (!mx) return;
    if (eventId.startsWith('local-')) return;
    if (eventId.startsWith('~')) return;

    const content = {
      'm.relates_to': {
        rel_type: 'm.annotation',
        event_id: eventId,
        key: emoji,
      },
    };

    try {
      await mx.sendEvent(roomId, 'm.reaction', content);
    } catch {
      const token = (mx as any).getAccessToken?.();
      const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
      const txnId = Date.now();
      const res = await fetch(
        `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.reaction/${txnId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(content),
        }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to react');
      }
    }
  }, [mx, roomId, eventId]);

  const removeReaction = useCallback(async (emoji: string) => {
    if (!mx) return;

    try {
      const reactions = await mx.relations(roomId, eventId, 'm.annotation', 'm.reaction');
      const myReactionEvent = reactions.find((e: any) =>
        e.getContent()['m.relates_to']?.key === emoji &&
        e.getSender() === mx.getUserId()
      );

      if (myReactionEvent) {
        await mx.redactEvent(roomId, myReactionEvent.getId());
      }
    } catch (e) {
      console.warn('[reactions] Failed to remove reaction:', e);
      throw e;
    }
  }, [mx, roomId, eventId]);

  return { addReaction, removeReaction };
}

export function getReactionsFromEvent(event: any): Reaction[] {
  const reactions: Map<string, { count: number; userIds: Set<string> }> = new Map();

  // This would be implemented in the message display logic
  // to aggregate reactions from related events

  return Array.from(reactions.entries()).map(([emoji, data]) => ({
    emoji,
    count: data.count,
    userIds: Array.from(data.userIds),
    hasUserReacted: false, // Set based on current user
  }));
}
