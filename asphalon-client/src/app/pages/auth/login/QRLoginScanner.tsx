import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  Box,
  Text,
  Button,
  Icon,
  Icons,
  Spinner,
  color,
  config,
} from 'folds';
import { MatrixError } from 'matrix-js-sdk';
import { Html5Qrcode } from 'html5-qrcode';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { CustomLoginResponse, LoginError, login, useLoginComplete } from './loginUtil';

type QRPayload = {
  homeserver: string;
  login_token: string;
  server_name: string;
};

function QRLoginError({ message }: { message: string }) {
  return (
    <Box
      style={{
        backgroundColor: color.Critical.Container,
        color: color.Critical.OnContainer,
        padding: config.space.S300,
        borderRadius: config.radii.R400,
      }}
      justifyContent="Start"
      alignItems="Start"
      gap="300"
    >
      <Icon size="300" filled src={Icons.Warning} />
      <Box direction="Column" gap="100">
        <Text size="L400">QR Login</Text>
        <Text size="T300">
          <b>{message}</b>
        </Text>
      </Box>
    </Box>
  );
}

export function QRLoginScanner() {
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerDivId = 'qr-reader';

  const [loginState, startLogin] = useAsyncCallback<
    CustomLoginResponse,
    MatrixError,
    Parameters<typeof login>
  >(useCallback(login, []));

  useLoginComplete(loginState.status === AsyncStatus.Success ? loginState.data : undefined);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {
        // scanner may already be stopped
      }
      scannerRef.current.clear();
      scannerRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current.clear();
        scannerRef.current = null;
      }
    };
  }, []);

  const startScanner = useCallback(async () => {
    setScanError(null);
    setScanning(true);

    try {
      const html5Qr = new Html5Qrcode(readerDivId);
      scannerRef.current = html5Qr;

      await html5Qr.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        async (decodedText) => {
          // QR code scanned successfully
          await stopScanner();

          try {
            const payload: QRPayload = JSON.parse(decodedText);
            if (!payload.homeserver || !payload.login_token) {
              setScanError('Invalid QR code. Not an Asphalon login code.');
              return;
            }

            startLogin(payload.homeserver, {
              type: 'm.login.token',
              token: payload.login_token,
              initial_device_display_name: 'Asphalon Web (QR)',
            });
          } catch {
            setScanError('Invalid QR code format. Please scan an Asphalon login QR code.');
          }
        },
        () => {
          // QR scan failure callback (called continuously when no QR detected) - ignore
        }
      );
    } catch (err: any) {
      setScanning(false);
      if (err?.toString?.().includes('NotAllowedError')) {
        setScanError('Camera access denied. Please allow camera access and try again.');
      } else if (err?.toString?.().includes('NotFoundError')) {
        setScanError('No camera found on this device.');
      } else {
        setScanError('Failed to start camera. Please try again.');
      }
    }
  }, [startLogin, stopScanner]);

  // Show login progress/error after scan
  if (loginState.status === AsyncStatus.Loading) {
    return (
      <Box direction="Column" alignItems="Center" gap="300" style={{ padding: '1rem 0' }}>
        <Spinner size="400" variant="Secondary" />
        <Text size="T300">Logging in...</Text>
      </Box>
    );
  }

  if (loginState.status === AsyncStatus.Error) {
    return (
      <Box direction="Column" gap="300">
        {loginState.error.errcode === LoginError.Forbidden && (
          <QRLoginError message="Login token expired or invalid. Please generate a new QR code." />
        )}
        {loginState.error.errcode === LoginError.UserDeactivated && (
          <QRLoginError message="This account has been deactivated." />
        )}
        {loginState.error.errcode === LoginError.RateLimited && (
          <QRLoginError message="Too many login attempts. Please try again later." />
        )}
        {loginState.error.errcode !== LoginError.Forbidden &&
          loginState.error.errcode !== LoginError.UserDeactivated &&
          loginState.error.errcode !== LoginError.RateLimited && (
            <QRLoginError message="Login failed. Please try again." />
          )}
        <Button
          onClick={() => {
            setScanError(null);
            startScanner();
          }}
          variant="Secondary"
          fill="Soft"
          size="400"
          radii="400"
        >
          <Text size="B400">Try Again</Text>
        </Button>
      </Box>
    );
  }

  return (
    <Box direction="Column" gap="300">
      {scanError && <QRLoginError message={scanError} />}

      {!scanning ? (
        <Box direction="Column" alignItems="Center" gap="300">
          <Text size="T300" style={{ color: 'var(--mx-tc-surface-low, #aaa)', textAlign: 'center' }}>
            Scan a QR code from a logged-in Asphalon device to instantly log in.
          </Text>
          <Button
            onClick={startScanner}
            variant="Secondary"
            fill="Soft"
            size="400"
            radii="400"
            style={{ width: '100%' }}
          >
            <Icon size="200" src={Icons.Plus} />
            <Text size="B400">Scan QR Code</Text>
          </Button>
        </Box>
      ) : (
        <Box direction="Column" alignItems="Center" gap="300">
          <Box
            style={{
              width: '100%',
              maxWidth: 300,
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            <div id={readerDivId} style={{ width: '100%' }} />
          </Box>
          <Text size="T200" style={{ color: 'var(--mx-tc-surface-low, #aaa)' }}>
            Point your camera at the QR code shown on your other device.
          </Text>
          <Button
            onClick={stopScanner}
            variant="Secondary"
            fill="Soft"
            size="300"
            radii="300"
          >
            <Text size="B300">Cancel</Text>
          </Button>
        </Box>
      )}
    </Box>
  );
}
