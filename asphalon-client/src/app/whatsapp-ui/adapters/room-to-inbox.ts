import { MatrixClient, Room } from 'matrix-js-sdk';
import { Unread } from '../../../types/matrix/room';

export type MessageStatus = 'READ' | 'DELIVERED' | 'SENT';

export type Inbox = {
  id: string;
  name: string;
  image: string;
  lastMessage?: string;
  timestamp?: string;
  messageStatus?: MessageStatus;
  notificationsCount?: number;
  isPinned?: boolean;
  isOnline?: boolean;
  isDirect: boolean;
};

function formatTimestamp(ts: number | undefined): string | undefined {
  if (!ts) return undefined;
  const date = new Date(ts);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  }
  return date.toLocaleDateString([], { month: '2-digit', day: '2-digit', year: '2-digit' });
}

function getLastMessageBody(room: Room): string | undefined {
  const timeline = room.getLiveTimeline().getEvents();
  for (let i = timeline.length - 1; i >= 0; i--) {
    const event = timeline[i];
    const type = event.getType();
    if (type === 'm.room.message') {
      const content = event.getContent();
      const msgtype = content.msgtype;
      if (msgtype === 'm.text') return content.body;
      if (msgtype === 'm.image') return 'Photo';
      if (msgtype === 'm.video') return 'Video';
      if (msgtype === 'm.audio') return 'Audio';
      if (msgtype === 'm.file') return 'Document';
      return content.body || 'Message';
    }
    if (type === 'm.room.encrypted') {
      return 'Encrypted message';
    }
  }
  return undefined;
}

function getMessageStatus(mx: MatrixClient, room: Room): MessageStatus | undefined {
  const timeline = room.getLiveTimeline().getEvents();
  for (let i = timeline.length - 1; i >= 0; i--) {
    const event = timeline[i];
    if (event.getType() === 'm.room.message' && event.getSender() === mx.getUserId()) {
      // Check read receipts for this event
      const eventId = event.getId();
      if (!eventId) return 'SENT';
      const receiptUsers = room.getReceiptsForEvent(event);
      const otherReceipts = receiptUsers.filter((r: any) => r.userId !== mx.getUserId());
      if (otherReceipts.length > 0) return 'READ';
      return 'DELIVERED';
    }
  }
  return undefined;
}

export function roomToInbox(
  mx: MatrixClient,
  room: Room,
  isDirect: boolean,
  avatarUrl: string | undefined,
  unread?: Unread
): Inbox {
  const lastTs = room.getLastActiveTimestamp();

  return {
    id: room.roomId,
    name: room.name || 'Unnamed Chat',
    image: avatarUrl || '',
    lastMessage: getLastMessageBody(room),
    timestamp: formatTimestamp(lastTs),
    messageStatus: getMessageStatus(mx, room),
    notificationsCount: unread ? unread.total : undefined,
    isPinned: false,
    isOnline: undefined, // Set separately via useUserPresence
    isDirect,
  };
}
