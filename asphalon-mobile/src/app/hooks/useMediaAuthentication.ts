import { useState, useEffect } from 'react';
import { useMatrixClient } from './useMatrixClient';

export function useMediaAuthentication(): boolean {
  const mx = useMatrixClient();
  const [useAuthentication, setUseAuthentication] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const versions = await mx?.getVersions();
        setUseAuthentication(versions?.versions?.includes('v1.11') || false);
      } catch {
        setUseAuthentication(false);
      }
    };
    checkAuth();
  }, [mx]);

  return useAuthentication;
}
