import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Box, Text, Button, Icon, Icons } from 'folds';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { SettingTile } from '../../../components/setting-tile';
import QRCode from 'qrcode';

const QR_EXPIRY_SECONDS = 120;

export function LinkDeviceQR() {
  const mx = useMatrixClient();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expiresIn, setExpiresIn] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cleanup = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const generateQR = useCallback(async () => {
    setError(null);
    setQrDataUrl(null);
    cleanup();

    try {
      // Get a login token from Synapse
      // POST /_matrix/client/v3/login/get_token
      const response = await mx.http.authedRequest<{ login_token: string; expires_in_ms: number }>(
        'POST' as any,
        '/login/get_token',
        undefined,
        {},
        { prefix: '/_matrix/client/v3' },
      );

      const loginToken = response.login_token;
      const homeserver = mx.getHomeserverUrl();

      // Create QR payload
      const payload = JSON.stringify({
        homeserver,
        login_token: loginToken,
        server_name: homeserver.replace(/^https?:\/\//, ''),
      });

      const dataUrl = await QRCode.toDataURL(payload, {
        width: 256,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
      });

      setQrDataUrl(dataUrl);
      setExpiresIn(QR_EXPIRY_SECONDS);

      // Countdown timer
      timerRef.current = setInterval(() => {
        setExpiresIn((prev) => {
          if (prev <= 1) {
            cleanup();
            setQrDataUrl(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err: any) {
      console.error('[Asphalon] Failed to generate login QR:', err);
      if (err?.httpStatus === 404) {
        setError('Login token generation is not supported by this homeserver.');
      } else {
        setError('Failed to generate QR code. Please try again.');
      }
    }
  }, [mx, cleanup]);

  return (
    <SettingTile
      title="Link Another Device"
      description="Generate a QR code to quickly log in on another device."
      after={
        !qrDataUrl ? (
          <Button
            onClick={generateQR}
            variant="Secondary"
            fill="Soft"
            size="300"
            radii="300"
            outlined
          >
            <Text size="B300">Generate QR</Text>
          </Button>
        ) : (
          <Button
            onClick={() => { cleanup(); setQrDataUrl(null); }}
            variant="Secondary"
            fill="Soft"
            size="300"
            radii="300"
          >
            <Text size="B300">Close</Text>
          </Button>
        )
      }
    >
      {error && (
        <Text size="T200" style={{ color: 'var(--mx-critical-main, #e74c3c)' }}>
          {error}
        </Text>
      )}
      {qrDataUrl && (
        <Box direction="Column" alignItems="Center" gap="300" style={{ padding: '1rem 0' }}>
          <img
            src={qrDataUrl}
            alt="Login QR Code"
            style={{ width: 200, height: 200, borderRadius: 8 }}
          />
          <Text size="T200" style={{ color: 'var(--mx-tc-surface-low, #aaa)' }}>
            Scan this QR code from the Asphalon login screen.
            Expires in {Math.floor(expiresIn / 60)}:{String(expiresIn % 60).padStart(2, '0')}
          </Text>
        </Box>
      )}
    </SettingTile>
  );
}
