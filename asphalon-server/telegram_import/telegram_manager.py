from telethon import TelegramClient
from telethon.types import Chat, Channel
from config import TELEGRAM_API_ID, TELEGRAM_API_HASH, SESSION_DIR
import os
from typing import Optional, List, Dict, Any

class TelegramManager:
    def __init__(self, phone: str):
        self.phone = phone
        self.session_path = os.path.join(SESSION_DIR, f"{phone}")
        self.client = TelegramClient(self.session_path, TELEGRAM_API_ID, TELEGRAM_API_HASH)

    async def send_code_request(self) -> Dict[str, Any]:
        """Send code to phone number"""
        async with self.client:
            result = await self.client.send_code_request(self.phone)
            return {
                'phone_code_hash': result.phone_code_hash,
                'phone': self.phone
            }

    async def verify_code(self, code: str, phone_code_hash: str) -> bool:
        """Verify the code and sign in"""
        async with self.client:
            try:
                await self.client.sign_in(self.phone, code, phone_code_hash=phone_code_hash)
                return True
            except Exception as e:
                print(f"Sign in failed: {e}")
                return False

    async def get_dialogs(self) -> List[Dict[str, Any]]:
        """Get list of chats (dialogs)"""
        async with self.client:
            dialogs = []
            async for dialog in self.client.iter_dialogs():
                chat = dialog.entity
                chat_data = {
                    'id': chat.id,
                    'name': dialog.title or 'Unknown',
                    'is_group': isinstance(chat, (Chat, Channel)),
                    'message_count': dialog.unread_count,
                    'type': 'group' if isinstance(chat, (Chat, Channel)) else 'private'
                }
                dialogs.append(chat_data)
            return dialogs

    async def export_chat(self, chat_id: int, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        """Export messages from a chat"""
        messages = []
        async with self.client:
            async for message in self.client.iter_messages(chat_id, limit=limit):
                if not message.text:
                    continue

                sender_name = 'Unknown'
                if message.sender_id:
                    try:
                        sender = await self.client.get_entity(message.sender_id)
                        sender_name = sender.first_name or sender.username or str(sender.id)
                    except:
                        sender_name = str(message.sender_id)

                msg_data = {
                    'timestamp': message.date.isoformat() if message.date else None,
                    'sender': sender_name,
                    'sender_id': str(message.sender_id) if message.sender_id else None,
                    'content': message.text or '',
                    'has_media': message.media is not None,
                    'media_type': message.media.__class__.__name__ if message.media else None,
                }
                messages.append(msg_data)

            return messages
