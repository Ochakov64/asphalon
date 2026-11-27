import { useState, useEffect, useCallback } from 'react';
import { useMatrixClient } from './useMatrixClient';

type PremiumState = {
  isPremium: boolean;
  isLoading: boolean;
  refresh: () => void;
};

export function usePremium(): PremiumState {
  const mx = useMatrixClient();
  const [isPremium, setIsPremium] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const check = useCallback(async () => {
    if (!mx) { setIsLoading(false); return; }
    try {
      const userId = mx.getUserId();
      const token = (mx as any).getAccessToken?.();
      const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
      const res = await fetch(
        `${baseUrl}/_matrix/client/v3/user/${encodeURIComponent(userId!)}/account_data/net.asphalon.premium`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setIsPremium(data?.active === true);
      } else {
        setIsPremium(false);
      }
    } catch {
      setIsPremium(false);
    } finally {
      setIsLoading(false);
    }
  }, [mx]);

  useEffect(() => { check(); }, [check]);

  return { isPremium, isLoading, refresh: check };
}
