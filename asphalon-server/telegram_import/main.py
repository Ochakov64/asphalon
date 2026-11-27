from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from telegram_manager import TelegramManager
from matrix_importer import MatrixImporter
from typing import Optional, Dict, Any

app = FastAPI(title="Asphalon Telegram Import Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request models
class PhoneRequest(BaseModel):
    phone: str

class CodeVerifyRequest(BaseModel):
    phone: str
    code: str
    phone_code_hash: str

class ChatExportRequest(BaseModel):
    phone: str
    chat_id: int
    limit: Optional[int] = None

class ImportToMatrixRequest(BaseModel):
    phone: str
    chat_id: int
    room_id: str
    user_id: str
    limit: Optional[int] = None

# Routes
@app.post('/telegram/request-code')
async def request_code(req: PhoneRequest):
    """Start Telegram auth - send code to phone"""
    try:
        manager = TelegramManager(req.phone)
        result = await manager.send_code_request()
        return {
            'success': True,
            'phone_code_hash': result['phone_code_hash'],
            'phone': result['phone']
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post('/telegram/verify-code')
async def verify_code(req: CodeVerifyRequest):
    """Verify code and sign in"""
    try:
        manager = TelegramManager(req.phone)
        success = await manager.verify_code(req.code, req.phone_code_hash)
        if not success:
            raise HTTPException(status_code=400, detail='Invalid code')
        return {'success': True, 'phone': req.phone}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get('/telegram/chats')
async def get_chats(phone: str):
    """Get list of chats for authenticated user"""
    try:
        manager = TelegramManager(phone)
        chats = await manager.get_dialogs()
        return {'success': True, 'chats': chats}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post('/telegram/export')
async def export_chat(req: ChatExportRequest):
    """Export messages from a Telegram chat"""
    try:
        manager = TelegramManager(req.phone)
        messages = await manager.export_chat(req.chat_id, req.limit)
        return {
            'success': True,
            'chat_id': req.chat_id,
            'message_count': len(messages),
            'messages': messages
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post('/telegram/import-to-matrix')
async def import_to_matrix(req: ImportToMatrixRequest):
    """Export from Telegram and import into Matrix room"""
    try:
        # Export from Telegram
        manager = TelegramManager(req.phone)
        messages = await manager.export_chat(req.chat_id, req.limit)

        # Import into Matrix
        importer = MatrixImporter(req.room_id, req.user_id)
        result = await importer.import_messages(messages)

        return {
            'success': True,
            'imported': result['imported'],
            'failed': result['failed'],
            'total': result['total']
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get('/health')
async def health():
    return {'status': 'ok'}

if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host='0.0.0.0', port=8000)
