import { MatrixClient, MatrixEvent, Room } from 'matrix-js-sdk';
import { getDisplayName } from '../utils/string';

export type FileDisplay = {
  file: {
    url: string;
    type: string;
    name: string;
    size: number;
    duration?: number; // ms, audio only
  };
  type: string; // IMAGE, VIDEO, AUDIO, etc.
};

export type MessageReaction = { emoji: string; count: number; byMe: boolean };

export type MessageDisplay = {
  _id: string;
  message: string;
  sender: {
    _id: string;
    name: string;
    picture: string;
  };
  conversation: string;
  files: FileDisplay[];
  createdAt: string;
  expiresAt?: string;
  isTrustKey?: boolean;
  reactions?: MessageReaction[];
  replyTo?: { senderName: string; text: string };
};

function mxcToUrl(mx: MatrixClient, mxcUrl: string | undefined): string {
  if (!mxcUrl) return '';
  // ASPHALON: Use authenticated media endpoint (/_matrix/client/v1/media/download/)
  // Required for servers running Matrix spec v1.11+ which enforce authenticated media access.
  // The useAuthentication flag also implies allowRedirects=true (MSC3916), so <img> tags
  // can follow the redirect to load the content without needing auth headers.
  const httpUrl = mx.mxcUrlToHttp(mxcUrl, undefined, undefined, undefined, false, true, true);
  if (!httpUrl) {
    console.warn('[Asphalon] Failed to convert MXC URL:', mxcUrl);
    return '';
  }
  return httpUrl;
}

function extractFiles(mx: MatrixClient, event: MatrixEvent): FileDisplay[] {
  const content = event.getContent();
  const msgtype = content.msgtype;

  if (msgtype === 'm.image') {
    const imageUrl = mxcToUrl(mx, content.url);
    return [{
      file: {
        url: imageUrl,
        type: content.info?.mimetype || 'image/png',
        name: content.body || 'image',
        size: content.info?.size || 0,
      },
      type: 'IMAGE',
    }];
  }

  if (msgtype === 'm.video') {
    return [{
      file: {
        url: mxcToUrl(mx, content.url),
        type: content.info?.mimetype || 'video/mp4',
        name: content.body || 'video',
        size: content.info?.size || 0,
      },
      type: 'VIDEO',
    }];
  }

  if (msgtype === 'm.audio') {
    return [{
      file: {
        url: mxcToUrl(mx, content.url),
        type: content.info?.mimetype || 'audio/mpeg',
        name: content.body || 'audio',
        size: content.info?.size || 0,
        duration: content.info?.duration as number | undefined,
      },
      type: 'AUDIO',
    }];
  }

  if (msgtype === 'm.file') {
    return [{
      file: {
        url: mxcToUrl(mx, content.url),
        type: content.info?.mimetype || 'application/octet-stream',
        name: content.body || 'file',
        size: content.info?.size || 0,
      },
      type: 'FILE',
    }];
  }

  return [];
}

export function matrixEventToMessage(
  mx: MatrixClient,
  event: MatrixEvent,
  room: Room
): MessageDisplay | null {
  const type = event.getType();

  // Only convert m.room.message events
  if (type !== 'm.room.message' && type !== 'm.room.encrypted') {
    return null;
  }

  const id = event.getId();
  if (id && id.startsWith('~')) return null; // SDK local echo — not yet confirmed by server

  const senderId = event.getSender();
  if (!senderId) return null;

  const member = room.getMember(senderId);
  const content = event.getContent();

  const files = type === 'm.room.message' ? extractFiles(mx, event) : [];

  // ASPHALON: Handle encrypted messages with friendly message
  // For file messages (m.image, m.video, m.file, m.audio), don't show body text (it's just the filename)
  let message = '';
  if (type === 'm.room.encrypted') {
    message = '🔒 This message is encrypted';
  } else if (files.length === 0) {
    // Only set message text if there are no files
    message = content.body || '';
  }
  // If there are files, leave message empty to avoid duplicate filename display

  // Safely get avatar URL
  let avatarUrl = '';
  try {
    avatarUrl = member?.getAvatarUrl(mx.baseUrl, 96, 96, 'crop', false, false) || '';
  } catch {
    // Avatar URL fetch failed, use empty string
  }

  const expiresAt = content['net.asphalon.expires_at'] as string | undefined;
  const isTrustKey = content['net.asphalon.trust_key'] === true;

  return {
    _id: event.getId() || `${event.getTs()}-${senderId}`,
    message,
    sender: {
      _id: senderId,
      name: getDisplayName(member?.name, senderId) || 'Unknown',
      picture: avatarUrl,
    },
    conversation: room.roomId,
    files,
    createdAt: new Date(event.getTs()).toISOString(),
    ...(expiresAt ? { expiresAt } : {}),
    ...(isTrustKey ? { isTrustKey: true } : {}),
  };
}

export function getTimelineMessages(
  mx: MatrixClient,
  room: Room
): MessageDisplay[] {
  const timeline = room.getLiveTimeline().getEvents();
  const myId = mx.getUserId();

  // First pass: build reaction map and reply source map
  const reactionMap: Record<string, Record<string, { count: number; byMe: boolean }>> = {};
  const eventById: Record<string, MatrixEvent> = {};

  for (const event of timeline) {
    const id = event.getId();
    if (id) eventById[id] = event;

    if (event.getType() === 'm.reaction') {
      const rel = event.getContent()['m.relates_to'];
      if (rel?.rel_type === 'm.annotation' && rel.event_id && rel.key) {
        const target = rel.event_id as string;
        const emoji = rel.key as string;
        if (!reactionMap[target]) reactionMap[target] = {};
        if (!reactionMap[target][emoji]) reactionMap[target][emoji] = { count: 0, byMe: false };
        reactionMap[target][emoji].count++;
        if (event.getSender() === myId) reactionMap[target][emoji].byMe = true;
      }
    }
  }

  const messages: MessageDisplay[] = [];

  for (const event of timeline) {
    const msg = matrixEventToMessage(mx, event, room);
    if (!msg) continue;

    // Attach reactions
    const rxMap = reactionMap[msg._id];
    if (rxMap) {
      msg.reactions = Object.entries(rxMap).map(([emoji, { count, byMe }]) => ({ emoji, count, byMe }));
    }

    // Attach reply quote
    const relatesTo = event.getContent()['m.relates_to'];
    const replyToId = relatesTo?.['m.in_reply_to']?.event_id as string | undefined;
    if (replyToId) {
      const replyEvent = eventById[replyToId];
      if (replyEvent) {
        const replySender = replyEvent.getSender() ?? '';
        const replyMember = room.getMember(replySender);
        const senderName = getDisplayName(replyMember?.name, replySender) || 'Unknown';
        const replyContent = replyEvent.getContent();
        // Strip mx-reply fallback blockquote from body
        let text = (replyContent.body as string) || '';
        text = text.replace(/^> <[^>]+>[^\n]*\n(> [^\n]*\n)*\n?/, '').trim();
        msg.replyTo = { senderName, text: text || '…' };
      }
    }

    messages.push(msg);
  }

  // Sort messages by timestamp (oldest first)
  messages.sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return timeA - timeB;
  });

  return messages;
}
