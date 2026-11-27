import { useState, useEffect, useCallback } from 'react';
import { Share } from 'react-native';
import { useMatrixClient } from './useMatrixClient';

const ACCOUNT_DATA_TYPE = 'net.asphalon.referral_code';

function generateCode(userId: string): string {
  // Deterministic short code: base36 of a hash of the userId
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (Math.imul(31, hash) + userId.charCodeAt(i)) | 0;
  }
  // Always positive, base36, padded to 6 chars
  return Math.abs(hash).toString(36).toUpperCase().padStart(6, '0').slice(-6);
}

type ReferralState = {
  code: string | null;
  shareReferral: () => Promise<void>;
};

export function useReferral(): ReferralState {
  const mx = useMatrixClient();
  const [code, setCode] = useState<string | null>(null);

  const fetchOrCreate = useCallback(async () => {
    if (!mx) return;
    const userId = mx.getUserId();
    const token = (mx as any).getAccessToken?.();
    if (!userId || !token) return;

    const baseUrl = (mx as any).baseUrl || 'https://matrix.example.com';
    const url = `${baseUrl}/_matrix/client/v3/user/${encodeURIComponent(userId)}/account_data/${ACCOUNT_DATA_TYPE}`;

    // Try to fetch existing code
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        if (data?.code) {
          setCode(data.code);
          return;
        }
      }
    } catch {}

    // Generate and save a new code
    const newCode = generateCode(userId);
    try {
      await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code: newCode }),
      });
    } catch {}
    setCode(newCode);
  }, [mx]);

  useEffect(() => { fetchOrCreate(); }, [fetchOrCreate]);

  const shareReferral = useCallback(async () => {
    if (!code) return;
    const link = `https://asphalon.com/premium?ref=${code}`;
    await Share.share({
      message: `Join me on Asphalon — the secure messenger. Use my referral link to get started:\n${link}`,
      url: link,
    });
  }, [code]);

  return { code, shareReferral };
}
