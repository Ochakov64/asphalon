import { MatrixClient, Room } from 'matrix-js-sdk';
import { Unread } from '../types/matrix';
import { getRoomAvatarUrl, getDirectRoomAvatarUrl } from '../utils/room';
import { dateHandler } from '../utils/date';
import { getDisplayName } from '../utils/string';

export type UserDisplay = {
  _id: string;
  name: string;
  picture: string;
};

export type ConversationDisplay = {
  _id: string;
  name: string;
  picture: string;
  isGroup: boolean;
  latestMessage: {
    message: string;
    createdAt: string;
  } | null;
  unread: number;
  timestamp: string;
  users: UserDisplay[];
  memberCount: number; // Total member count including current user
};

function getLastMessageInfo(room: Room): { message: string; createdAt: string } | null {
  try {
    const timeline = room.getLiveTimeline()?.getEvents();
    if (!timeline) return null;

    for (let i = timeline.length - 1; i >= 0; i--) {
      const event = timeline[i];
      if (!event) continue;

      const type = event.getType();
      if (type === 'm.room.message') {
        const content = event.getContent();
        const msgtype = content?.msgtype;
        let message = content?.body || 'Message';
        if (msgtype === 'm.image') message = 'Photo';
        else if (msgtype === 'm.video') message = 'Video';
        else if (msgtype === 'm.audio') message = 'Audio';
        else if (msgtype === 'm.file') message = 'Document';
        return {
          message,
          createdAt: new Date(event.getTs()).toISOString(),
        };
      }
      if (type === 'm.room.encrypted') {
        return {
          message: 'Encrypted message',
          createdAt: new Date(event.getTs()).toISOString(),
        };
      }
    }
    return null;
  } catch (err) {
    console.error('Error getting last message info:', err);
    return null;
  }
}

export function roomToConversation(
  mx: MatrixClient,
  room: Room,
  isDirect: boolean,
  useAuthentication: boolean,
  unread?: Unread
): ConversationDisplay {
  // Get avatar URL safely
  let avatarUrl: string | undefined = undefined;
  try {
    avatarUrl = isDirect
      ? getDirectRoomAvatarUrl(mx, room, 96, useAuthentication)
      : getRoomAvatarUrl(mx, room, 96, useAuthentication);
  } catch (err) {
    console.error('Error getting room avatar:', err);
  }

  const latestMessage = getLastMessageInfo(room);

  let lastTs = 0;
  try {
    lastTs = room.getLastActiveTimestamp() || 0;
  } catch {
    // Ignore
  }

  // Get members safely
  let users: UserDisplay[] = [];
  let memberCount = 0;
  try {
    const members = room.getJoinedMembers() || [];
    memberCount = members.length; // Total count including current user
    users = members
      .filter((m) => m && m.userId !== mx.getUserId())
      .slice(0, 10)
      .map((m) => {
        let picture = '';
        try {
          picture = m.getAvatarUrl(mx.baseUrl, 96, 96, 'crop', false, false) || '';
        } catch {
          // Avatar URL fetch failed
        }
        return {
          _id: m.userId || '',
          name: getDisplayName(m.name, m.userId) || 'Unknown',
          picture,
        };
      });
  } catch (err) {
    console.error('Error getting room members:', err);
  }

  // Ensure at least 1 member (current user) if no members found
  if (memberCount === 0) {
    memberCount = 1;
  }

  return {
    _id: room.roomId || '',
    name: room.name || 'Unnamed Chat',
    picture: avatarUrl || '',
    isGroup: !isDirect,
    latestMessage,
    unread: unread?.total ?? 0,
    timestamp: lastTs ? dateHandler(lastTs) : '',
    users,
    memberCount,
  };
}
