# Telegram Chat Import Service

FastAPI server for importing Telegram chat history into Asphalon (Matrix) rooms.

## Setup

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure environment

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

**Required:**
- `TELEGRAM_API_ID` — from https://my.telegram.org
- `TELEGRAM_API_HASH` — from https://my.telegram.org
- `MATRIX_HOMESERVER` — your Synapse URL (e.g., https://matrix.example.com)
- `MATRIX_ADMIN_TOKEN` — Synapse admin token (get from `/admin` account or server config)

### 3. Run the server

```bash
python main.py
```

Server starts on `http://localhost:8000`

Test it:
```bash
curl http://localhost:8000/health
```

## API Endpoints

### POST `/telegram/request-code`
Start auth flow — send code to phone number.

**Body:**
```json
{
  "phone": "+1 (555) 123-4567"
}
```

**Response:**
```json
{
  "success": true,
  "phone_code_hash": "...",
  "phone": "+1 (555) 123-4567"
}
```

---

### POST `/telegram/verify-code`
Verify the code and sign in to Telegram.

**Body:**
```json
{
  "phone": "+1 (555) 123-4567",
  "code": "123456",
  "phone_code_hash": "..."
}
```

**Response:**
```json
{
  "success": true,
  "phone": "+1 (555) 123-4567"
}
```

---

### GET `/telegram/chats?phone={phone}`
Get list of user's Telegram chats.

**Response:**
```json
{
  "success": true,
  "chats": [
    {
      "id": 123456789,
      "name": "My Chat",
      "type": "private",
      "message_count": 150
    }
  ]
}
```

---

### POST `/telegram/export`
Export messages from a Telegram chat.

**Body:**
```json
{
  "phone": "+1 (555) 123-4567",
  "chat_id": 123456789,
  "limit": 1000
}
```

**Response:**
```json
{
  "success": true,
  "chat_id": 123456789,
  "message_count": 150,
  "messages": [
    {
      "timestamp": "2024-01-15T10:30:00",
      "sender": "John",
      "sender_id": "123456",
      "content": "Hello!",
      "has_media": false,
      "media_type": null
    }
  ]
}
```

---

### POST `/telegram/import-to-matrix`
Export from Telegram AND import into Matrix room (complete flow).

**Body:**
```json
{
  "phone": "+1 (555) 123-4567",
  "chat_id": 123456789,
  "room_id": "!roomid:matrix.example.com",
  "user_id": "@user:matrix.example.com",
  "limit": 1000
}
```

**Response:**
```json
{
  "success": true,
  "imported": 150,
  "failed": 0,
  "total": 150
}
```

---

## How It Works

1. **Phone Auth**: Client sends phone → server calls Telegram API → code sent to phone
2. **Code Verify**: Client sends code → server verifies with Telegram → creates session
3. **Chat List**: Server fetches user's chats from Telegram
4. **Export**: Server downloads all messages from selected chat
5. **Import**: Messages are sent to Matrix room via Synapse admin API with original timestamps

## Sessions

Telegram sessions are stored in `./sessions/` directory (configured in `.env`). Each phone number gets its own session file.

To logout:
```bash
rm sessions/{phone}
```

## Notes

- **Rate limiting**: Add delays between requests to Telegram to avoid hitting rate limits
- **Media**: Currently messages are imported but media files are not (future enhancement)
- **Timestamps**: Original Telegram message timestamps are preserved in Matrix
- **Sender info**: Original sender info stored in custom Matrix event fields:
  - `net.asphalon.import_sender` — display name
  - `net.asphalon.import_sender_id` — Telegram user ID
  - `net.asphalon.import_source` — always "telegram"

## Troubleshooting

### "Invalid Telegram credentials"
Check `TELEGRAM_API_ID` and `TELEGRAM_API_HASH` in `.env`

### "Synapse admin token invalid"
Get a valid admin token from your Synapse server config or `/admin` account

### "Session already exists"
Delete the session file: `rm sessions/{phone}`

### "Import hangs or fails"
- Check network connectivity
- Ensure Synapse admin API is accessible
- Check server logs for details
