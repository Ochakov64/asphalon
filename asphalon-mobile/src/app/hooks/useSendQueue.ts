import { useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAtom } from 'jotai';
import { atom } from 'jotai';
import NetInfo from '@react-native-community/netinfo';
import { useMatrixClient } from './useMatrixClient';

export interface QueuedMessage {
  _id: string;
  roomId: string;
  content: Record<string, any>;
  txnId: string;
  createdAt: string;
  retries: number;
  lastRetry?: string;
}

const QUEUE_KEY = '@asphalon/send_queue';
const MAX_RETRIES = 5;
const BACKOFF_DELAYS = [5000, 30000, 120000, 600000, 3600000]; // 5s, 30s, 2m, 10m, 1h

// Atom for queue state to trigger UI updates
export const sendQueueAtom = atom<QueuedMessage[]>([]);

export function useSendQueue() {
  const mx = useMatrixClient();
  const [queue, setQueue] = useAtom(sendQueueAtom);
  const processingRef = useRef(false);

  // Load queue on mount
  useEffect(() => {
    const loadQueue = async () => {
      try {
        const stored = await AsyncStorage.getItem(QUEUE_KEY);
        if (stored) {
          const messages = JSON.parse(stored) as QueuedMessage[];
          setQueue(messages);
        }
      } catch (e) {
        console.warn('[queue] Failed to load queue:', e);
      }
    };
    loadQueue();
  }, [setQueue]);

  // Save queue whenever it changes
  useEffect(() => {
    const saveQueue = async () => {
      try {
        if (queue.length > 0) {
          await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
        } else {
          await AsyncStorage.removeItem(QUEUE_KEY);
        }
      } catch (e) {
        console.warn('[queue] Failed to save queue:', e);
      }
    };
    saveQueue();
  }, [queue]);

  // Process queue on network reconnect
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && queue.length > 0 && !processingRef.current) {
        processQueue();
      }
    });
    return unsubscribe;
  }, [queue]);

  const processQueue = useCallback(async () => {
    if (processingRef.current || !mx || queue.length === 0) return;
    processingRef.current = true;

    const newQueue = [...queue];
    let changed = false;

    for (let i = newQueue.length - 1; i >= 0; i--) {
      const msg = newQueue[i];
      const now = Date.now();
      const lastRetry = msg.lastRetry ? new Date(msg.lastRetry).getTime() : msg.createdAt ? new Date(msg.createdAt).getTime() : now;
      const delay = BACKOFF_DELAYS[Math.min(msg.retries, BACKOFF_DELAYS.length - 1)];

      // Skip if not ready to retry yet
      if (now - lastRetry < delay) {
        continue;
      }

      try {
        const token = (mx as any).getAccessToken?.();
        const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';

        const res = await fetch(
          `${baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(msg.roomId)}/send/m.room.message/${msg.txnId}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(msg.content),
          }
        );

        if (res.ok) {
          console.log('[queue] Message sent:', msg.txnId);
          newQueue.splice(i, 1);
          changed = true;
        } else if (msg.retries < MAX_RETRIES) {
          msg.retries++;
          msg.lastRetry = new Date().toISOString();
          changed = true;
          console.log('[queue] Retry', msg.retries, 'for', msg.txnId);
        } else {
          console.warn('[queue] Max retries exceeded for', msg.txnId);
          newQueue.splice(i, 1);
          changed = true;
        }
      } catch (e) {
        console.warn('[queue] Send failed:', e);
        if (msg.retries < MAX_RETRIES) {
          msg.retries++;
          msg.lastRetry = new Date().toISOString();
          changed = true;
        } else {
          newQueue.splice(i, 1);
          changed = true;
        }
      }
    }

    if (changed) {
      setQueue(newQueue);
    }
    processingRef.current = false;
  }, [mx, queue, setQueue]);

  const addToQueue = useCallback(
    (roomId: string, content: Record<string, any>, txnId: string) => {
      const msg: QueuedMessage = {
        _id: `queued-${txnId}`,
        roomId,
        content,
        txnId,
        createdAt: new Date().toISOString(),
        retries: 0,
      };
      setQueue([...queue, msg]);
      console.log('[queue] Message queued:', txnId);
    },
    [queue, setQueue]
  );

  const removeFromQueue = useCallback(
    (txnId: string) => {
      setQueue(queue.filter((m) => m.txnId !== txnId));
      console.log('[queue] Removed from queue:', txnId);
    },
    [queue, setQueue]
  );

  const retryMessage = useCallback(
    (txnId: string) => {
      const msg = queue.find((m) => m.txnId === txnId);
      if (msg) {
        msg.retries = 0;
        msg.lastRetry = undefined;
        setQueue([...queue]);
        processQueue();
      }
    },
    [queue, setQueue, processQueue]
  );

  return {
    queue,
    addToQueue,
    removeFromQueue,
    retryMessage,
    processQueue,
  };
}
