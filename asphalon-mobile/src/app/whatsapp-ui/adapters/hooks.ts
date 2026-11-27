import { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import { RoomEvent, MatrixEvent, Room } from 'matrix-js-sdk';
import {
  ConversationDisplay,
  roomToConversation,
  MessageDisplay,
  getTimelineMessages,
  matrixEventToMessage,
  getShortUsername,
} from '@asphalon/shared';

// Strip "@alice:matrix.example.com" → "alice". For anything else (real
// display names, room titles, fallback strings) leave it untouched.
function shortenIfMatrixId(name: string | undefined | null): string {
  if (!name) return '';
  return name.startsWith('@') && name.includes(':') ? getShortUsername(name) : name;
}
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useAtom } from 'jotai';
import { sendQueueAtom } from '../../hooks/useSendQueue';

// ── Local message emitter for optimistic updates ──────────────────────────────
type MessageListener = (roomId: string, msg: MessageDisplay) => void;
const messageListeners = new Set<MessageListener>();
export function onLocalMessage(fn: MessageListener) {
  messageListeners.add(fn);
  return () => { messageListeners.delete(fn); };
}
export function emitLocalMessage(roomId: string, msg: MessageDisplay) {
  messageListeners.forEach(fn => fn(roomId, msg));
}

/**
 * Helper to extract room name from sync data state events
 */
function getRoomNameFromSyncData(
  roomData: any,
  myUserId: string,
  roomNames?: Record<string, string>,
  roomId?: string
): string {
  // First check the pre-fetched room names
  if (roomNames && roomId && roomNames[roomId]) {
    return roomNames[roomId];
  }

  const stateEvents = roomData?.state?.events || [];
  const nameEvent = stateEvents.find((e: any) => e.type === 'm.room.name');
  if (nameEvent?.content?.name) {
    return nameEvent.content.name;
  }

  // Try to get from members if it's a DM
  const memberEvents = stateEvents.filter((e: any) => e.type === 'm.room.member');
  // Find the other member (not me)
  const otherMember = memberEvents.find(
    (e: any) => e.state_key !== myUserId && e.content?.membership === 'join'
  );
  if (otherMember?.content?.displayname) {
    return otherMember.content.displayname;
  }
  if (otherMember?.state_key) {
    // Use short user ID as fallback
    return otherMember.state_key.split(':')[0].replace('@', '');
  }

  return 'Chat';
}

/**
 * Helper to get last message from sync data
 */
function getLastMessageFromSyncData(roomData: any): { message: string; createdAt: string } | null {
  const timelineEvents = roomData?.timeline?.events || [];
  // Find last m.room.message event
  for (let i = timelineEvents.length - 1; i >= 0; i--) {
    const event = timelineEvents[i];
    if (event.type === 'm.room.message') {
      const msgtype = event.content?.msgtype;
      let message = event.content?.body || 'Message';
      if (msgtype === 'm.image') message = 'Photo';
      else if (msgtype === 'm.video') message = 'Video';
      else if (msgtype === 'm.audio') message = 'Audio';
      else if (msgtype === 'm.file') message = 'Document';
      return {
        message,
        createdAt: new Date(event.origin_server_ts || Date.now()).toISOString(),
      };
    }
  }
  return null;
}

/**
 * Returns all conversations (DMs + groups) sorted by activity.
 */
export function useConversations(allChats: string[]): ConversationDisplay[] {
  const mx = useMatrixClient();

  const conversations = useMemo(() => {
    if (!mx) return [];

    // First try SDK rooms
    const sdkConversations = allChats
      .map((roomId) => {
        const room = mx.getRoom(roomId);
        if (!room) return null;
        const isDirect = (room as any).isDirect?.() || false;
        const total = (room as any).getUnreadNotificationCount?.('total') ?? 0;
        const highlight = (room as any).getUnreadNotificationCount?.('highlight') ?? 0;
        const conv = roomToConversation(mx as any, room as any, isDirect, false, { total, highlight });
        return { ...conv, name: shortenIfMatrixId(conv.name) };
      })
      .filter(Boolean) as ConversationDisplay[];

    if (sdkConversations.length > 0) {
      return sdkConversations;
    }

    // Fall back to manual sync data
    const syncData = (mx as any)._syncData;
    if (!syncData?.rooms?.join) {
      return [];
    }
    const joinedRooms = syncData.rooms.join;
    const myUserId = mx.getUserId() || '';
    const roomNames = (mx as any)._roomNames || {};

    return allChats
      .map((roomId): ConversationDisplay | null => {
        const roomData = joinedRooms[roomId];
        if (!roomData) return null;

        const name = getRoomNameFromSyncData(roomData, myUserId, roomNames, roomId);
        const latestMessage = getLastMessageFromSyncData(roomData);

        // Get member count from state events
        const stateEvents = roomData?.state?.events || [];
        const memberEvents = stateEvents.filter(
          (e: any) => e.type === 'm.room.member' && e.content?.membership === 'join'
        );
        const memberCount = Math.max(memberEvents.length, 1);
        const isGroup = memberCount > 2;

        // Get last activity timestamp
        const timelineEvents = roomData?.timeline?.events || [];
        const lastEvent = timelineEvents[timelineEvents.length - 1];
        const lastTs = lastEvent?.origin_server_ts || Date.now();

        return {
          _id: roomId,
          name,
          picture: '', // Could extract from state events if needed
          isGroup,
          latestMessage,
          unread: roomData.unread_notifications?.notification_count || 0,
          timestamp: new Date(lastTs).toISOString(),
          users: [], // Would need to build from member events
          memberCount,
        };
      })
      .filter(Boolean) as ConversationDisplay[];
  }, [mx, allChats]);

  // Filter out orphaned empty rooms (named 'Chat' with no messages and not a group)
  const filtered = useMemo(() =>
    conversations.filter(c =>
      c.latestMessage ||   // has at least one message
      c.isGroup ||         // is a group chat
      c.name !== 'Chat'    // has a real name even without messages
    ),
  [conversations]);

  return filtered;
}

/**
 * Returns a single conversation by room ID.
 */
export function useActiveConversation(roomId: string | undefined): ConversationDisplay | null {
  const mx = useMatrixClient();

  return useMemo(() => {
    if (!mx || !roomId) return null;

    // First try SDK room
    const room = mx.getRoom(roomId);
    if (room) {
      const isDirect = (room as any).isDirect?.() || false;
      try {
        const total = (room as any).getUnreadNotificationCount?.('total') ?? 0;
        const highlight = (room as any).getUnreadNotificationCount?.('highlight') ?? 0;
        const conv = roomToConversation(mx as any, room as any, isDirect, false, { total, highlight });
        return { ...conv, name: shortenIfMatrixId(conv.name) };
      } catch {
        // SDK conversion failed — fall back to manual sync data
      }
    }

    // Fall back to manual sync data
    const syncData = (mx as any)._syncData;
    if (!syncData?.rooms?.join?.[roomId]) {
      return null;
    }

    const roomData = syncData.rooms.join[roomId];
    const myUserId = mx.getUserId() || '';
    const roomNames = (mx as any)._roomNames || {};
    const name = getRoomNameFromSyncData(roomData, myUserId, roomNames, roomId);
    const latestMessage = getLastMessageFromSyncData(roomData);

    const stateEvents = roomData?.state?.events || [];
    const memberEvents = stateEvents.filter(
      (e: any) => e.type === 'm.room.member' && e.content?.membership === 'join'
    );
    const memberCount = Math.max(memberEvents.length, 1);
    const isGroup = memberCount > 2;

    const timelineEvents = roomData?.timeline?.events || [];
    const lastEvent = timelineEvents[timelineEvents.length - 1];
    const lastTs = lastEvent?.origin_server_ts || Date.now();

    return {
      _id: roomId,
      name,
      picture: '',
      isGroup,
      latestMessage,
      unread: roomData.unread_notifications?.notification_count || 0,
      timestamp: new Date(lastTs).toISOString(),
      users: [],
      memberCount,
    };
  }, [mx, roomId]);
}

/**
 * Helper to convert manual sync event to MessageDisplay
 */
function syncEventToMessage(event: any, roomId: string): MessageDisplay | null {
  if (event.type !== 'm.room.message') return null;

  const senderId = event.sender;
  const content = event.content || {};
  const msgtype = content.msgtype;

  // Build file attachments for media message types
  const files: any[] = [];
  if (msgtype === 'm.image' || msgtype === 'm.file' || msgtype === 'm.audio' || msgtype === 'm.video') {
    const mxcUrl: string = content.url || content.file?.url || '';
    const fileType =
      msgtype === 'm.image' ? 'IMAGE' :
      msgtype === 'm.video' ? 'VIDEO' :
      msgtype === 'm.audio' ? 'AUDIO' : 'FILE';
    files.push({
      file: {
        url: mxcUrl,
        type: content.info?.mimetype || '',
        name: content.body || 'attachment',
        size: content.info?.size || 0,
      },
      type: fileType,
    });
  }

  // Use a human-readable fallback for the message text
  let messageText = content.body || '';
  if (msgtype === 'm.image') messageText = content.body || 'Photo';
  else if (msgtype === 'm.video') messageText = content.body || 'Video';
  else if (msgtype === 'm.audio') messageText = content.body || 'Audio';
  else if (msgtype === 'm.file') messageText = content.body || 'Document';

  const result: any = {
    _id: event.event_id || `${event.origin_server_ts}-${senderId}`,
    message: messageText,
    createdAt: new Date(event.origin_server_ts || Date.now()).toISOString(),
    sender: {
      _id: senderId || '',
      name: senderId?.split(':')[0]?.replace('@', '') || 'Unknown',
      picture: '',
    },
    conversation: roomId,
    files,
  };
  if (content?.['net.asphalon.expires_at']) result.expiresAt = content['net.asphalon.expires_at'];
  // Carry transaction_id so manual-path dedup can match against optimistic _txnId
  if (event.unsigned?.transaction_id) result._txnId = event.unsigned.transaction_id;
  return result;
}

/**
 * Returns messages for a room, sorted by timestamp.
 */
function filterExpired(msgs: MessageDisplay[]): MessageDisplay[] {
  const now = Date.now();
  return msgs.filter(m => !m.expiresAt || new Date(m.expiresAt).getTime() > now);
}

export function useMessages(
  roomId: string | undefined
): MessageDisplay[] {
  const mx = useMatrixClient();
  const [messages, setMessages] = useState<MessageDisplay[]>([]);
  const expiryTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const prevRoomId = useRef<string | undefined>(undefined);

  // Re-run the main effect when the SDK finishes its first sync so that we switch
  // from the manual REST poll path to the SDK event-listener path.
  const [sdkSyncState, setSdkSyncState] = useState<string>(() => mx?.getSyncState() ?? '');
  useEffect(() => {
    if (!mx) return;
    const handler = (state: string) => setSdkSyncState(state);
    mx.on('sync' as any, handler);
    return () => { mx.off('sync' as any, handler); };
  }, [mx]);

  const scheduleExpiry = useCallback((msgs: MessageDisplay[]) => {
    // Clear existing timers
    expiryTimers.current.forEach(clearTimeout);
    expiryTimers.current = [];
    const now = Date.now();
    msgs.forEach(m => {
      if (!m.expiresAt) return;
      const delay = new Date(m.expiresAt).getTime() - now;
      if (delay <= 0) return;
      const t = setTimeout(() => {
        setMessages(prev => prev.filter(p => p._id !== m._id));
      }, delay);
      expiryTimers.current.push(t);
    });
  }, []);

  useEffect(() => {
    if (!mx || !roomId) {
      if (prevRoomId.current !== roomId) {
        setMessages([]);
        prevRoomId.current = roomId;
      }
      return;
    }

    // Only wipe state on genuine room change, not on every effect re-run
    const roomChanged = prevRoomId.current !== roomId;
    if (roomChanged) {
      prevRoomId.current = roomId;
    }

    const room = mx.getRoom(roomId);

    // If SDK room exists, use it
    if (room) {
      try {
        const displayMessages = filterExpired(getTimelineMessages(mx as any, room as any));
        // Only replace messages on room change or when we actually have messages.
        // Avoid wiping optimistic messages when the SDK timeline is temporarily empty
        // (happens briefly during the initial sync after startClient).
        if (roomChanged || displayMessages.length > 0) {
          setMessages(displayMessages);
          scheduleExpiry(displayMessages);
        }

        // Listen for new messages
        const handleRoomTimeline = (event: MatrixEvent) => {
          if (event.getRoomId() !== roomId) return;

          // Redaction events: remove the target message from state
          if ((event as any).getType?.() === 'm.room.redaction') {
            const redactedId = (event as any).getAssociatedId?.()
              ?? (event as any).getContent?.()?.redacts;
            if (redactedId) {
              setMessages(prev => prev.filter(m => m._id !== redactedId));
            }
            return;
          }

          // Edit events: update the original message's text in state
          const relatesToEdit = (event as any).getContent?.()?.['m.relates_to'];
          if (relatesToEdit?.rel_type === 'm.replace' && relatesToEdit.event_id) {
            const newBody = (event as any).getContent?.()?.['m.new_content']?.body ?? '';
            setMessages(prev => prev.map(m =>
              m._id === relatesToEdit.event_id ? { ...m, message: newBody } : m
            ));
            return;
          }

          // Reaction events: update target message's reaction chips in-place
          if ((event as any).getType?.() === 'm.reaction') {
            const rel = (event as any).getContent?.()?.['m.relates_to'];
            if (rel?.rel_type === 'm.annotation' && rel.event_id && rel.key) {
              const targetId = rel.event_id as string;
              const emoji = rel.key as string;
              const byMe = (event as any).getSender?.() === mx.getUserId();
              setMessages(prev => prev.map(m => {
                if (m._id !== targetId) return m;
                const existing = m.reactions ?? [];
                const idx = existing.findIndex(r => r.emoji === emoji);
                if (idx >= 0) {
                  const updated = [...existing];
                  updated[idx] = { ...updated[idx], count: updated[idx].count + 1, byMe: updated[idx].byMe || byMe };
                  return { ...m, reactions: updated };
                }
                return { ...m, reactions: [...existing, { emoji, count: 1, byMe }] };
              }));
            }
            return;
          }

          {
            const msg = matrixEventToMessage(mx as any, event as any, room as any);
            if (msg) {
              // SDK local echoes get IDs like "~!roomId:txnId" — we handle optimistic state
              // ourselves via local-${txnId}. Ignore these to prevent ghost duplicates.
              if (msg._id.startsWith('~')) return;
              const expiresAt = (event as any).getContent?.()?.['net.asphalon.expires_at'];
              if (expiresAt) {
                (msg as any).expiresAt = expiresAt;
                const delay = new Date(expiresAt).getTime() - Date.now();
                if (delay > 0) {
                  const t = setTimeout(() => {
                    setMessages(prev => prev.filter(p => p._id !== msg._id));
                  }, delay);
                  expiryTimers.current.push(t);
                } else {
                  return; // already expired, don't add
                }
              }
              // Check if this is a server echo of an optimistic message (dedupe)
              const txnId = (event as any).getUnsigned?.()?.transaction_id;
              setMessages((prev) => {
                if (txnId) {
                  const optimisticIdx = prev.findIndex(m => (m as any)._txnId === txnId);
                  if (optimisticIdx >= 0) {
                    const next = [...prev];
                    next[optimisticIdx] = msg;
                    return next;
                  }
                }
                // Not a known optimistic, or no txnId — insert in chronological order
                if (prev.some(m => m._id === msg._id)) return prev;
                return [...prev, msg].sort((a, b) =>
                  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                );
              });
            }
          }
        };

        mx.on(RoomEvent.Timeline, handleRoomTimeline);

        // The SDK mutates a pending event's ID in place from "~!roomId:txnId" to
        // the real "$abc..." once the server confirms, then fires this event.
        // No fresh Timeline event arrives for the real ID, so without this our
        // optimistic local-${txnId} message keeps its placeholder ID forever.
        const handleLocalEchoUpdated = (event: any, room: any) => {
          if (room?.roomId !== roomId) return;
          const newId = event?.getId?.();
          const txnId = event?.getTxnId?.() ?? event?.getUnsigned?.()?.transaction_id;
          if (!newId || !txnId || newId.startsWith('~')) return;
          setMessages(prev => prev.map(m =>
            (m as any)._txnId === txnId && m._id.startsWith('local-')
              ? { ...m, _id: newId }
              : m
          ));
        };
        mx.on('Room.localEchoUpdated' as any, handleLocalEchoUpdated);

        // Listen for optimistic local messages on SDK path too
        const unsubLocal = onLocalMessage((rid, msg) => {
          if (rid !== roomId) return;
          setMessages(prev => {
            if (prev.some(m => m._id === msg._id)) return prev;
            return [...prev, msg];
          });
        });

        return () => {
          mx.off(RoomEvent.Timeline, handleRoomTimeline);
          mx.off('Room.localEchoUpdated' as any, handleLocalEchoUpdated);
          unsubLocal();
          expiryTimers.current.forEach(clearTimeout);
        };
      } catch {
        // SDK room failed — fall back to manual sync data
      }
    }

    // Fall back to manual sync data
    const syncData = (mx as any)._syncData;
    const roomData = syncData?.rooms?.join?.[roomId];
    if (!roomData) {
      setMessages([]);
      return;
    }

    const timelineEvents = roomData?.timeline?.events || [];
    const displayMessages = filterExpired(
      timelineEvents
        .map((event: any) => syncEventToMessage(event, roomId))
        .filter(Boolean) as MessageDisplay[]
    );

    setMessages(displayMessages);
    scheduleExpiry(displayMessages);

    // Poll for new messages every 3 seconds on manual sync path
    const token = (mx as any).getAccessToken?.();
    const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
    const pollTimer = setInterval(async () => {
      try {
        const res = await fetch(
          `${baseUrl}/_matrix/client/v3/sync?timeout=0`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) return;
        const data = await res.json();
        const newEvents = data?.rooms?.join?.[roomId]?.timeline?.events || [];
        if (newEvents.length === 0) return;
        const newMsgs = filterExpired(
          newEvents
            .map((e: any) => syncEventToMessage(e, roomId))
            .filter(Boolean) as MessageDisplay[]
        );
        setMessages(prev => {
          const result = [...prev];
          let changed = false;
          for (const msg of newMsgs) {
            // Try to replace an optimistic message by txnId first, then fall back to _id
            const txnId = (msg as any)._txnId;
            const existingIdx = txnId
              ? result.findIndex(m => (m as any)._txnId === txnId)
              : result.findIndex(m => m._id === msg._id);
            if (existingIdx >= 0) {
              result[existingIdx] = msg;
              changed = true;
            } else if (!result.some(m => m._id === msg._id)) {
              result.push(msg);
              changed = true;
            }
          }
          return changed ? result : prev;
        });
      } catch { /* polling error — ignore */ }
    }, 3000);

    // Listen for optimistic local messages
    const unsubLocal = onLocalMessage((rid, msg) => {
      if (rid !== roomId) return;
      setMessages(prev => {
        if (prev.some(m => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });

    return () => {
      clearInterval(pollTimer);
      unsubLocal();
      expiryTimers.current.forEach(clearTimeout);
    };
  // sdkSyncState causes re-run when SDK finishes first sync → switches to SDK path
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mx, roomId, scheduleExpiry, sdkSyncState]);

  return messages;
}

/**
 * Send a message to a room.
 */
export function useSendMessage() {
  const mx = useMatrixClient();
  const [queue, setQueue] = useAtom(sendQueueAtom);

  return useCallback(
    async (roomId: string, message: string, expiresInSeconds?: number) => {
      if (!mx) throw new Error('Matrix client not initialized');

      const content: Record<string, any> = {
        body: message,
        msgtype: 'm.text',
      };

      if (expiresInSeconds && expiresInSeconds > 0) {
        content['net.asphalon.expires_at'] = new Date(Date.now() + expiresInSeconds * 1000).toISOString();
      }

      const txnId = String(Date.now());

      const buildOptimistic = (unsent = false): MessageDisplay => ({
        _id: `local-${txnId}`,
        message,
        sender: {
          _id: mx.getUserId() || '',
          name: mx.getUserId()?.split(':')[0]?.replace('@', '') || '',
          picture: '',
        },
        conversation: roomId,
        files: [],
        createdAt: new Date().toISOString(),
        ...(expiresInSeconds && expiresInSeconds > 0
          ? { expiresAt: content['net.asphalon.expires_at'] }
          : {}),
        _txnId: txnId,
        isUnsent: unsent,
      } as any);

      emitLocalMessage(roomId, buildOptimistic(false));

      const token = (mx as any).getAccessToken?.();
      const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';

      const restSend = async () => {
        const res = await fetch(
          `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.room.message/${txnId}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(content),
          }
        );
        if (!res.ok) throw new Error('HTTP ' + res.status);
      };

      // Rooms with m.room.encryption: SDK blocks sends (no E2EE support). Bypass to REST directly.
      const isEncrypted = !!(mx as any).isRoomEncrypted?.(roomId);
      if (isEncrypted) {
        try {
          await restSend();
        } catch (err) {
          console.warn('[send] Message failed, queuing:', txnId);
          setQueue([...queue, {
            _id: `queued-${txnId}`,
            roomId,
            content,
            txnId,
            createdAt: new Date().toISOString(),
            retries: 0,
          }]);
          emitLocalMessage(roomId, buildOptimistic(true));
        }
      } else {
        // Non-encrypted: try SDK first; race against 3s timeout (sdk issue #496)
        const sdkSend = mx.sendMessage(roomId, content as any, txnId);
        const sdkTimeout = new Promise<never>((_, rej) =>
          setTimeout(() => rej(new Error('sdk-timeout')), 3000)
        );
        try {
          await Promise.race([sdkSend, sdkTimeout]);
        } catch {
          try {
            await restSend();
          } catch (err) {
            console.warn('[send] Message failed, queuing:', txnId);
            setQueue([...queue, {
              _id: `queued-${txnId}`,
              roomId,
              content,
              txnId,
              createdAt: new Date().toISOString(),
              retries: 0,
            }]);
            emitLocalMessage(roomId, buildOptimistic(true));
          }
        }
      }
    },
    [mx, queue, setQueue]
  );
}

/**
 * Send typing notification.
 */
export function useSendTyping() {
  const mx = useMatrixClient();

  return useCallback(
    async (roomId: string, isTyping: boolean) => {
      if (!mx) return;

      try {
        await mx.sendTyping(roomId, isTyping, 30000);
      } catch {
        // typing notification failed — non-critical
      }
    },
    [mx]
  );
}

/**
 * Load older messages (scroll to top).
 */
export function useScrollback() {
  const mx = useMatrixClient();

  return useCallback(
    async (roomId: string) => {
      if (!mx) throw new Error('Matrix client not initialized');

      const room = mx.getRoom(roomId);
      if (!room) throw new Error('Room not found');

      return mx.scrollback(room, 20);
    },
    [mx]
  );
}

/**
 * Get online users in a room.
 */
export function useOnlineUsers(roomId: string | undefined): Set<string> {
  const mx = useMatrixClient();
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!mx || !roomId) {
      setOnlineUsers(new Set());
      return;
    }

    const room = mx.getRoom(roomId);
    if (!room) {
      setOnlineUsers(new Set());
      return;
    }

    // Get members with presence
    const members = room.getJoinedMembers();
    const online = new Set<string>();

    members.forEach((member) => {
      if ((member as any).getPresenceStatus?.() === 'online') {
        online.add(member.userId);
      }
    });

    setOnlineUsers(online);

    // Listen for presence changes
    const handlePresence = () => {
      const updated = new Set<string>();
      members.forEach((member) => {
        if ((member as any).getPresenceStatus?.() === 'online') {
          updated.add(member.userId);
        }
      });
      setOnlineUsers(updated);
    };

    (mx as any).on('presence', handlePresence);

    return () => {
      (mx as any).off('presence', handlePresence);
    };
  }, [mx, roomId]);

  return onlineUsers;
}

/**
 * Get typing users in a room.
 */
export function useTypingUsers(roomId: string | undefined): Set<string> {
  const mx = useMatrixClient();
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!mx || !roomId) {
      setTypingUsers(new Set());
      return;
    }

    const room = mx.getRoom(roomId);
    if (!room) {
      setTypingUsers(new Set());
      return;
    }

    const handleTyping = () => {
      const typing = (room as any).getTypingUsers?.() ?? [];
      setTypingUsers(new Set(typing));
    };

    (mx as any).on('RoomMember.typing', handleTyping);

    return () => {
      (mx as any).off('RoomMember.typing', handleTyping);
    };
  }, [mx, roomId]);

  return typingUsers;
}

/**
 * Returns whether anyone is typing in a room (boolean).
 */
export function useTypingStatus(roomId: string | undefined): boolean {
  const typingUsers = useTypingUsers(roomId);
  const mx = useMatrixClient();
  const myUserId = mx?.getUserId();

  // Filter out self from typing users
  const othersTyping = Array.from(typingUsers).filter((id) => id !== myUserId);
  return othersTyping.length > 0;
}

/**
 * Send a read receipt for a message (respects user privacy setting).
 */
export function useSendReadReceipt() {
  const mx = useMatrixClient();

  return useCallback(
    async (roomId: string, eventId: string) => {
      if (!mx || !eventId || eventId.startsWith('local-')) return;

      // Check user preference
      const pref = await AsyncStorage.getItem('@asphalon/read_receipts').catch(() => null);
      if (pref === 'false') return;

      try {
        const room = mx.getRoom(roomId);
        const event = room?.findEventById(eventId);
        if (event) {
          await mx.sendReadReceipt(event as any);
          return;
        }
      } catch { /* SDK failed — try REST */ }

      // REST fallback
      try {
        const token = (mx as any).getAccessToken?.();
        const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
        await fetch(
          `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/receipt/m.read/${encodeURIComponent(eventId)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: '{}',
          }
        );
      } catch { /* non-critical */ }
    },
    [mx]
  );
}

/**
 * Returns the delivery/read status of a sent message.
 */
// Read receipts disabled — always shows single grey ✓ until re-enabled
export function useMessageStatus(
  _roomId: string,
  _eventId: string,
  _isMe: boolean
): 'sent' | 'delivered' | 'read' {
  return 'sent';
}
