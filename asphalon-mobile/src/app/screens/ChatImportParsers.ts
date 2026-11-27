export interface ParsedMessage {
  timestamp: string; // ISO format
  sender: string;
  content: string;
  isSystem: boolean;
}

export interface ParsedChat {
  messages: ParsedMessage[];
  startDate: string;
  endDate: string;
  senderCount: number;
  senders: string[];
}

/**
 * Parse Telegram JSON export
 */
export function parseTelegramExport(jsonContent: string): ParsedChat {
  try {
    const data = JSON.parse(jsonContent);
    const messages = data.messages || [];

    const parsed: ParsedMessage[] = [];
    const senderSet = new Set<string>();

    for (const msg of messages) {
      // Skip service messages (join, leave, etc)
      if (msg.type && msg.type !== 'message') {
        continue;
      }

      // Skip empty messages
      if (!msg.text && !msg.text_entities) {
        continue;
      }

      let text = '';
      if (typeof msg.text === 'string') {
        text = msg.text;
      } else if (Array.isArray(msg.text)) {
        // text_entities format
        text = msg.text.map((t: any) => (typeof t === 'string' ? t : t.text || '')).join('');
      }

      if (!text) continue;

      const sender = msg.from || msg.from_id || 'Unknown';
      senderSet.add(sender);

      parsed.push({
        timestamp: new Date(msg.date * 1000).toISOString(),
        sender: String(sender),
        content: text,
        isSystem: false,
      });
    }

    const timestamps = parsed.map(m => new Date(m.timestamp).getTime());
    const startDate = Math.min(...timestamps);
    const endDate = Math.max(...timestamps);

    return {
      messages: parsed.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      senderCount: senderSet.size,
      senders: Array.from(senderSet),
    };
  } catch (e) {
    console.warn('[import] Telegram parse error:', e);
    throw new Error('Invalid Telegram export format');
  }
}

/**
 * Parse WhatsApp .txt export (line-based format)
 * Format: MM/DD/YY, HH:MM - Sender: message
 * Or: M/D/YY, H:MM AM/PM - Sender: message
 */
export function parseWhatsAppExport(textContent: string): ParsedChat {
  const lines = textContent.split('\n');
  const parsed: ParsedMessage[] = [];
  const senderSet = new Set<string>();

  // Regex for WhatsApp timestamp and sender
  // Matches: MM/DD/YY, HH:MM or M/D/YY, H:MM AM/PM - Sender: message
  const lineRegex = /^(\d{1,2}\/\d{1,2}\/\d{2}),\s(\d{1,2}:\d{2}\s?(?:AM|PM)?)\s-\s(.+?):\s(.*)$/i;

  let currentYear = new Date().getFullYear();
  let multilineBuffer: string | null = null;
  let multilineTimestamp: string | null = null;
  let multilineSender: string | null = null;

  for (const line of lines) {
    const match = line.match(lineRegex);

    if (match) {
      // Save previous multiline if any
      if (multilineBuffer && multilineTimestamp && multilineSender) {
        const sender = multilineSender;
        senderSet.add(sender);
        parsed.push({
          timestamp: multilineTimestamp,
          sender,
          content: multilineBuffer,
          isSystem: false,
        });
      }

      const [, datePart, timePart, sender, content] = match;

      // Parse date
      const [month, day, year] = datePart.split('/').map(Number);
      const fullYear = year < 50 ? 2000 + year : 1900 + year;

      // Parse time
      let hours = parseInt(timePart.split(':')[0]);
      const minutes = parseInt(timePart.split(':')[1]);
      const isPM = timePart.toLowerCase().includes('pm');
      const isAM = timePart.toLowerCase().includes('am');

      if (isPM && hours !== 12) hours += 12;
      if (isAM && hours === 12) hours = 0;

      const timestamp = new Date(fullYear, month - 1, day, hours, minutes).toISOString();

      senderSet.add(sender);
      parsed.push({
        timestamp,
        sender,
        content,
        isSystem: false,
      });

      multilineBuffer = null;
      multilineTimestamp = null;
      multilineSender = null;
    } else if (line.trim() && multilineTimestamp) {
      // Continuation of previous message
      multilineBuffer = (multilineBuffer || '') + '\n' + line;
    }
  }

  // Save final multiline if any
  if (multilineBuffer && multilineTimestamp && multilineSender) {
    const sender = multilineSender;
    senderSet.add(sender);
    parsed.push({
      timestamp: multilineTimestamp,
      sender,
      content: multilineBuffer,
      isSystem: false,
    });
  }

  if (parsed.length === 0) {
    throw new Error('No messages found in WhatsApp export');
  }

  const timestamps = parsed.map(m => new Date(m.timestamp).getTime());
  const startDate = Math.min(...timestamps);
  const endDate = Math.max(...timestamps);

  return {
    messages: parsed.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
    startDate: new Date(startDate).toISOString(),
    endDate: new Date(endDate).toISOString(),
    senderCount: senderSet.size,
    senders: Array.from(senderSet),
  };
}

/**
 * Import messages into a Matrix room
 * Uses Synapse admin API to batch-send historical events
 */
export async function importMessagesToRoom(
  roomId: string,
  messages: ParsedMessage[],
  accessToken: string,
  homeserverUrl: string
): Promise<{ imported: number; failed: number }> {
  let imported = 0;
  let failed = 0;

  for (const msg of messages) {
    try {
      const eventId = `$import_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const res = await fetch(
        `${homeserverUrl}/_matrix/client/v3/rooms/${encodeURIComponent(roomId)}/send/m.room.message`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            msgtype: 'm.text',
            body: msg.content,
            'net.asphalon.imported_at': msg.timestamp,
            'net.asphalon.import_sender': msg.sender,
          }),
        }
      );

      if (res.ok) {
        imported++;
      } else {
        failed++;
      }
    } catch (e) {
      console.warn('[import] Failed to send message:', e);
      failed++;
    }

    // Rate limit: 1 msg per 100ms
    await new Promise(r => setTimeout(r, 100));
  }

  return { imported, failed };
}
