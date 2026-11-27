import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BANDWIDTH_KEY = 'asphalon_browser_bandwidth';
const ESTIMATED_PAGE_SIZE = 2 * 1024 * 1024; // ~2MB per page load estimate
const FREE_LIMIT = 500 * 1024 * 1024; // 500MB

function getCurrentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function useBrowserBandwidth(isPremium: boolean) {
  const [usedBytes, setUsedBytes] = useState(0);
  const usedRef = useRef(0);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(BANDWIDTH_KEY);
        if (raw) {
          const data = JSON.parse(raw);
          if (data.month === getCurrentMonth()) {
            setUsedBytes(data.bytes);
            usedRef.current = data.bytes;
          } else {
            await AsyncStorage.setItem(BANDWIDTH_KEY, JSON.stringify({ month: getCurrentMonth(), bytes: 0 }));
          }
        }
      } catch {}
    })();
  }, []);

  const recordPageLoad = useCallback(() => {
    const newBytes = usedRef.current + ESTIMATED_PAGE_SIZE;
    usedRef.current = newBytes;
    setUsedBytes(newBytes);
    AsyncStorage.setItem(BANDWIDTH_KEY, JSON.stringify({
      month: getCurrentMonth(),
      bytes: newBytes,
    })).catch(() => {});
  }, []);

  const isOverLimit = !isPremium && usedBytes >= FREE_LIMIT;
  const usedMB = Math.round(usedBytes / (1024 * 1024));
  const limitMB = Math.round(FREE_LIMIT / (1024 * 1024));

  return { usedBytes, usedMB, limitMB, isOverLimit, recordPageLoad };
}
