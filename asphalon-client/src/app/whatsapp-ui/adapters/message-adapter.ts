import { MatrixClient, MatrixEvent, Room } from 'matrix-js-sdk';
import { getDisplayName } from '../utils/string';

export type FileDisplay = {
  file: {
    url: string;
    type: string;
    name: string;
    size: number;
  };
  type: string; // IMAGE, VIDEO, AUDIO, etc.
};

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
};

function mxcToUrl(mx: MatrixClient, mxcUrl: string | undefined): string {
  if (!mxcUrl) return '';
  // ASPHALON: Use authenticated media endpoint (/_matrix/client/v1/media/download/)
  // Required for servers running Matrix spec v1.11+ which enforce authenticated media access.
  const httpUrl = mx.mxcUrlToHttp(mxcUrl, undefined, undefined, undefined, false, true, true);
  if (!httpUrl) {
    console.error('Failed to convert MXC URL to HTTP:', mxcUrl);
    return '';
  }
  return httpUrl;
}

function extractFiles(mx: MatrixClient, event: MatrixEvent): FileDisplay[] {
  const content = event.getContent();
  const msgtype = content.msgtype;

  // ASPHALON: Debug logging
  console.log('extractFiles - msgtype:', msgtype, 'content:', content);

  if (msgtype === 'm.image') {
    const imageUrl = mxcToUrl(mx, content.url);
    console.log('Image detected - MXC URL:', content.url, '→ HTTP URL:', imageUrl);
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

  const senderId = event.getSender();
  if (!senderId) return null;

  const member = room.getMember(senderId);
  const content = event.getContent();

  const files = type === 'm.room.message' ? extractFiles(mx, event) : [];

  // ASPHALON: Debug - log what we extracted
  console.log('matrixEventToMessage - event type:', type, 'files extracted:', files.length, 'msgtype:', content.msgtype);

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
  };
}

export function getTimelineMessages(
  mx: MatrixClient,
  room: Room
): MessageDisplay[] {
  const timeline = room.getLiveTimeline().getEvents();
  const messages: MessageDisplay[] = [];

  for (const event of timeline) {
    const msg = matrixEventToMessage(mx, event, room);
    if (msg) {
      messages.push(msg);
    }
  }

  // ASPHALON: Sort messages by timestamp (oldest first)
  messages.sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return timeA - timeB;
  });

  return messages;
}
