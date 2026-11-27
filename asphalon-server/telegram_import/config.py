import os
from dotenv import load_dotenv

load_dotenv()

TELEGRAM_API_ID = int(os.getenv('TELEGRAM_API_ID', '0'))
TELEGRAM_API_HASH = os.getenv('TELEGRAM_API_HASH', '')

MATRIX_HOMESERVER = os.getenv('MATRIX_HOMESERVER', 'https://matrix.example.com')
MATRIX_ADMIN_TOKEN = os.getenv('MATRIX_ADMIN_TOKEN', '')

SESSION_DIR = os.getenv('SESSION_DIR', './sessions')
MEDIA_DIR = os.getenv('MEDIA_DIR', './media')

os.makedirs(SESSION_DIR, exist_ok=True)
os.makedirs(MEDIA_DIR, exist_ok=True)
