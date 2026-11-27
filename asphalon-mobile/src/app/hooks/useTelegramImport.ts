import { useState, useCallback } from 'react';
import { useMatrixClient } from './useMatrixClient';

interface ImportStatus {
  imported: number;
  failed: number;
  total: number;
}

interface TelegramChat {
  id: number;
  name: string;
  type: string;
  message_count: number;
}

export function useTelegramImport(serverUrl: string = 'http://localhost:8000') {
  const mx = useMatrixClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<ImportStatus | null>(null);

  const requestCode = useCallback(async (phone: string) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${serverUrl}/telegram/request-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || 'Failed to send code');
      }

      const data = await res.json();
      return data.phone_code_hash;
    } catch (e) {
      const msg = String(e);
      setError(msg);
      throw e;
    } finally {
      setLoading(false);
    }
  }, [serverUrl]);

  const verifyCode = useCallback(
    async (phone: string, code: string, phoneCodeHash: string) => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`${serverUrl}/telegram/verify-code`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, code, phone_code_hash: phoneCodeHash }),
        });

        if (!res.ok) {
          throw new Error('Invalid code');
        }

        return await res.json();
      } catch (e) {
        const msg = String(e);
        setError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [serverUrl]
  );

  const getChats = useCallback(
    async (phone: string): Promise<TelegramChat[]> => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`${serverUrl}/telegram/chats?phone=${encodeURIComponent(phone)}`);
        if (!res.ok) throw new Error('Failed to fetch chats');

        const data = await res.json();
        return data.chats || [];
      } catch (e) {
        const msg = String(e);
        setError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [serverUrl]
  );

  const importChat = useCallback(
    async (phone: string, chatId: number, roomId: string, limit?: number) => {
      if (!mx || !mx.getUserId()) {
        throw new Error('Not logged in');
      }

      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`${serverUrl}/telegram/import-to-matrix`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone,
            chat_id: chatId,
            room_id: roomId,
            user_id: mx.getUserId(),
            limit: limit || 1000,
          }),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.detail || 'Import failed');
        }

        const data = await res.json();
        setStatus({
          imported: data.imported || 0,
          failed: data.failed || 0,
          total: data.total || 0,
        });

        return data;
      } catch (e) {
        const msg = String(e);
        setError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [mx, serverUrl]
  );

  return {
    loading,
    error,
    status,
    requestCode,
    verifyCode,
    getChats,
    importChat,
  };
}
