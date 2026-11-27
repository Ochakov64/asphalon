import httpx
from config import MATRIX_HOMESERVER, MATRIX_ADMIN_TOKEN
from typing import List, Dict, Any
from datetime import datetime
import uuid

class MatrixImporter:
    def __init__(self, room_id: str, user_id: str):
        self.room_id = room_id
        self.user_id = user_id
        self.homeserver = MATRIX_HOMESERVER
        self.token = MATRIX_ADMIN_TOKEN

    async def import_messages(self, messages: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Import messages into Matrix room using admin API"""
        imported = 0
        failed = 0

        async with httpx.AsyncClient() as client:
            for msg in messages:
                try:
                    timestamp = int(datetime.fromisoformat(msg['timestamp']).timestamp() * 1000)

                    # Create event data
                    event = {
                        'type': 'm.room.message',
                        'content': {
                            'msgtype': 'm.text',
                            'body': msg['content'],
                            'net.asphalon.import_sender': msg['sender'],
                            'net.asphalon.import_sender_id': msg['sender_id'],
                            'net.asphalon.import_source': 'telegram',
                        },
                        'room_id': self.room_id,
                        'sender': self.user_id,
                        'origin_server_ts': timestamp,
                    }

                    # Use Synapse admin API to send event
                    event_id = str(uuid.uuid4())
                    url = f"{self.homeserver}/_synapse/admin/v1/rooms/{self.room_id}/send_event"

                    resp = await client.post(
                        url,
                        json=event,
                        headers={
                            'Authorization': f'Bearer {self.token}',
                            'Content-Type': 'application/json',
                        },
                        params={'user_id': self.user_id}
                    )

                    if resp.status_code in [200, 201]:
                        imported += 1
                    else:
                        print(f"Failed to import message: {resp.status_code} {resp.text}")
                        failed += 1

                except Exception as e:
                    print(f"Error importing message: {e}")
                    failed += 1

        return {
            'imported': imported,
            'failed': failed,
            'total': imported + failed
        }
