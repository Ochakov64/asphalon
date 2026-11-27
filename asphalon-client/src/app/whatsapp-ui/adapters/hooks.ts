import { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import { useAtomValue } from 'jotai';
import { RoomEvent, MatrixEvent, Room } from 'matrix-js-sdk';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { roomToUnreadAtom } from '../../state/room/roomToUnread';
import { useRoomTypingMember } from '../../hooks/useRoomTypingMembers';
import { factoryRoomIdByActivity } from '../../utils/sort';
import { mDirectAtom } from '../../state/mDirectList';
import { allInvitesAtom } from '../../state/room-list/inviteList';
// ASPHALON: Import from shared package
import {
  ConversationDisplay,
  roomToConversation,
  MessageDisplay,
  getTimelineMessages,
  matrixEventToMessage,
  getDisplayName,
} from '@asphalon/shared';

/**
 * Returns all conversations (DMs + groups) sorted by activity.
 */
export function useConversations(allChats: string[]): ConversationDisplay[] {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const roomToUnread = useAtomValue(roomToUnreadAtom);
  const mDirects = useAtomValue(mDirectAtom);

  const sortedChats = useMemo(
    () => Array.from(allChats).sort(factoryRoomIdByActivity(mx)),
    [mx, allChats]
  );

  const conversations = useMemo(() => {
    return sortedChats
      .map((roomId) => {
        try {
          const room = mx.getRoom(roomId);
          if (!room) return null;
          const isDirect = mDirects.has(roomId);
          const unread = roomToUnread.get(roomId);
          return roomToConversation(mx, room, isDirect, useAuthentication, unread);
        } catch (err) {
          console.error('Error converting room to conversation:', roomId, err);
          return null;
        }
      })
      .filter(Boolean) as ConversationDisplay[];
  }, [sortedChats, mx, mDirects, useAuthentication, roomToUnread]);

  return conversations;
}

/**
 * Returns the active conversation display for a given room ID.
 */
export function useActiveConversation(
  roomId: string | undefined
): ConversationDisplay | null {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const mDirects = useAtomValue(mDirectAtom);
  const roomToUnread = useAtomValue(roomToUnreadAtom);

  return useMemo(() => {
    try {
      if (!roomId) return null;
      const room = mx.getRoom(roomId);
      if (!room) return null;
      const isDirect = mDirects.has(roomId);
      const unread = roomToUnread.get(roomId);
      return roomToConversation(mx, room, isDirect, useAuthentication, unread);
    } catch (err) {
      console.error('Error in useActiveConversation:', roomId, err);
      return null;
    }
  }, [roomId, mx, mDirects, useAuthentication, roomToUnread]);
}

/**
 * Returns messages for a given room, with live updates.
 * ASPHALON: Loads ALL older messages via scrollback on initial load.
 */
export function useMessages(roomId: string | undefined): MessageDisplay[] {
  const mx = useMatrixClient();
  const [messages, setMessages] = useState<MessageDisplay[]>([]);
  const loadedRoomsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!roomId) {
      setMessages([]);
      return;
    }

    const room = mx.getRoom(roomId);
    if (!room) {
      setMessages([]);
      return;
    }

    // ASPHALON: Load ALL messages including scrollback for older messages
    const loadMessages = async () => {
      // Get initial messages from live timeline
      let allMessages = getTimelineMessages(mx, room);
      setMessages(allMessages);

      // ASPHALON: Load ALL older messages if we haven't already for this room
      if (!loadedRoomsRef.current.has(roomId)) {
        loadedRoomsRef.current.add(roomId);
        try {
          // Keep loading until we have all messages (max 5000 to prevent memory issues)
          const MAX_MESSAGES = 5000;
          let previousCount = 0;
          let attempts = 0;
          const MAX_ATTEMPTS = 100; // Safety limit: 100 batches * 50 = 5000 messages max

          while (allMessages.length < MAX_MESSAGES && attempts < MAX_ATTEMPTS) {
            previousCount = allMessages.length;
            await mx.scrollback(room, 50);
            allMessages = getTimelineMessages(mx, room);
            setMessages(allMessages);

            // If no new messages were loaded, we've reached the beginning
            if (allMessages.length === previousCount) {
              console.log('ASPHALON: Reached beginning of room history');
              break;
            }

            attempts++;
          }

          console.log('ASPHALON: Loaded ALL', allMessages.length, 'messages for room', roomId);
        } catch (err) {
          console.log('ASPHALON: Scrollback finished or error:', err);
        }
      }
    };

    loadMessages();

    // Listen for new events
    const handleTimeline = (event: MatrixEvent, eventRoom: Room | undefined) => {
      if (!eventRoom || eventRoom.roomId !== roomId) return;
      const msg = matrixEventToMessage(mx, event, eventRoom);
      if (msg) {
        setMessages((prev) => {
          // ASPHALON: Check if message already exists (prevent duplicates)
          if (prev.find((m) => m._id === msg._id)) {
            return prev;
          }
          // Add new message and sort by timestamp
          const newMessages = [...prev, msg];
          newMessages.sort((a, b) => {
            const timeA = new Date(a.createdAt).getTime();
            const timeB = new Date(b.createdAt).getTime();
            return timeA - timeB;
          });
          return newMessages;
        });
      }
    };

    mx.on(RoomEvent.Timeline, handleTimeline);
    return () => {
      mx.removeListener(RoomEvent.Timeline, handleTimeline);
    };
  }, [mx, roomId]);

  return messages;
}

/**
 * Returns the typing status for a room.
 */
export function useTypingStatus(roomId: string | undefined): boolean {
  const mx = useMatrixClient();
  const typingMembers = useRoomTypingMember(roomId || '');
  const filtered = typingMembers.filter((r) => r.userId !== mx.getUserId());
  return filtered.length > 0;
}

/**
 * Returns typing member names for a room.
 */
export function useTypingNames(roomId: string | undefined): string[] {
  const mx = useMatrixClient();
  const typingMembers = useRoomTypingMember(roomId || '');

  return useMemo(() => {
    return typingMembers
      .filter((r) => r.userId !== mx.getUserId())
      .map((r) => {
        const room = roomId ? mx.getRoom(roomId) : null;
        const member = room?.getMember(r.userId);
        return member?.name || r.userId;
      });
  }, [mx, roomId, typingMembers]);
}

/**
 * Returns a function to send a text message to a room.
 */
export function useSendMessage() {
  const mx = useMatrixClient();

  return useCallback(
    async (roomId: string, message: string) => {
      if (!message.trim()) return;
      await mx.sendMessage(roomId, {
        msgtype: 'm.text',
        body: message,
      });
    },
    [mx]
  );
}

/**
 * Returns a function to send a file to a room.
 */
export function useSendFile() {
  const mx = useMatrixClient();

  return useCallback(
    async (roomId: string, file: File) => {
      try {
        // Upload file to Matrix content repository
        let url: string;
        try {
          const uploadResponse = await mx.uploadContent(file, {
            type: file.type,
            name: file.name,
          });

          // ASPHALON: Handle various response formats from different SDK versions
          const contentUri = uploadResponse?.content_uri
            || (uploadResponse as any)?.content_uri
            || (typeof uploadResponse === 'string' ? uploadResponse : null);

          if (!contentUri) {
            console.error('ASPHALON: Upload failed: no content_uri in response', uploadResponse);
            throw new Error('Upload failed: no URL returned from server');
          }
          url = contentUri;
        } catch (uploadErr: any) {
          console.error('ASPHALON: Upload error:', uploadErr?.message, uploadErr?.httpStatus, uploadErr?.errcode);
          if (uploadErr?.httpStatus === 413) {
            throw new Error('File too large. Please choose a smaller file.');
          }
          throw new Error(uploadErr?.message || 'File upload failed. Please try again.');
        }

        let msgtype = 'm.file';
        const info: Record<string, unknown> = {
          mimetype: file.type,
          size: file.size,
        };

        if (file.type.startsWith('image/')) {
          msgtype = 'm.image';
          // ASPHALON: For images, try to get dimensions
          try {
            const img = new Image();
            const dimensions = await new Promise<{ w: number; h: number }>((resolve, reject) => {
              img.onload = () => resolve({ w: img.width, h: img.height });
              img.onerror = reject;
              img.src = URL.createObjectURL(file);
            });
            info.w = dimensions.w;
            info.h = dimensions.h;
            URL.revokeObjectURL(img.src);
          } catch {
            // Ignore dimension errors
          }
        } else if (file.type.startsWith('video/')) {
          msgtype = 'm.video';
        } else if (file.type.startsWith('audio/')) {
          msgtype = 'm.audio';
          // ASPHALON: For audio, try to get duration with timeout
          // Skip duration fetch for webm files as they may not be supported by Audio element
          if (!file.type.includes('webm')) {
            try {
              const audio = new Audio();
              const duration = await Promise.race([
                new Promise<number>((resolve, reject) => {
                  audio.onloadedmetadata = () => resolve(audio.duration);
                  audio.onerror = reject;
                  audio.src = URL.createObjectURL(file);
                }),
                new Promise<number>((_, reject) =>
                  setTimeout(() => reject(new Error('timeout')), 3000)
                )
              ]);
              info.duration = Math.round(duration * 1000); // Duration in milliseconds
              URL.revokeObjectURL(audio.src);
            } catch {
              // Ignore duration errors
            }
          }
        }

        // ASPHALON: Use sendEvent instead of sendMessage for file content
        // sendMessage has strict TypeScript types that reject extra fields like url/info
        // when the msgtype is a dynamic string. sendEvent accepts any content object.
        await mx.sendEvent(roomId, 'm.room.message', {
          msgtype,
          body: file.name,
          url,
          info,
        });
      } catch (err: any) {
        console.error('[Asphalon] File send failed:', err?.message);
        throw err;
      }
    },
    [mx]
  );
}

/**
 * Returns a function to send typing notifications.
 */
export function useSendTyping() {
  const mx = useMatrixClient();
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  return useCallback(
    (roomId: string) => {
      mx.sendTyping(roomId, true, 3000);

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        mx.sendTyping(roomId, false, 0);
      }, 1000);
    },
    [mx]
  );
}

/**
 * Returns online users from presence data.
 */
export function useOnlineUsers(userIds: string[]): Set<string> {
  const mx = useMatrixClient();

  return useMemo(() => {
    const online = new Set<string>();
    for (const userId of userIds) {
      const user = mx.getUser(userId);
      if (user && user.presence === 'online') {
        online.add(userId);
      }
    }
    return online;
  }, [mx, userIds]);
}

/**
 * Returns the invite count.
 */
export function useInviteCount(): number {
  const allInvites = useAtomValue(allInvitesAtom);
  return allInvites.length;
}

/**
 * Scrollback to load older messages.
 */
export function useScrollback() {
  const mx = useMatrixClient();

  return useCallback(
    async (roomId: string): Promise<boolean> => {
      const room = mx.getRoom(roomId);
      if (!room) return false;

      try {
        await mx.scrollback(room, 30);
        return true;
      } catch {
        return false;
      }
    },
    [mx]
  );
}

/**
 * Get current user info.
 */
export function useCurrentUser() {
  const mx = useMatrixClient();

  return useMemo(() => {
    const userId = mx.getUserId();
    if (!userId) return { _id: '', name: 'Unknown', picture: '' };
    const user = mx.getUser(userId);
    return {
      _id: userId,
      name: getDisplayName(user?.displayName, userId),
      picture: user?.avatarUrl
        ? mx.mxcUrlToHttp(user.avatarUrl, 96, 96, 'crop', false, false, false) || ''
        : '',
    };
  }, [mx]);
}

/**
 * Logout function.
 */
export function useLogout() {
  const mx = useMatrixClient();

  return useCallback(async () => {
    try {
      await mx.logout(true);
    } finally {
      mx.stopClient();
      localStorage.clear();
      window.location.reload();
    }
  }, [mx]);
}
