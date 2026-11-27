import { MatrixClient } from 'matrix-js-sdk';

export async function initializeE2EE(mx: MatrixClient): Promise<boolean> {
  try {
    if (mx.getCrypto()) return true; // already initialized

    // matrix-js-sdk v38 uses initRustCrypto() (Rust/WASM backend).
    // The WASM module (@matrix-org/matrix-sdk-crypto-wasm) requires Metro
    // to bundle .wasm assets and a custom fetch-based loader — not yet wired
    // up in this build. The call will throw, caught below.
    console.log('[E2EE] Initializing Rust crypto...');
    await mx.initRustCrypto();
    console.log('[E2EE] Rust crypto initialized');
    return true;
  } catch (e: any) {
    // Expected failure: WASM not bundled for React Native yet.
    // Rooms work fine unencrypted. Wire up WASM in Build 7.
    const msg = e?.message ?? String(e);
    if (msg.includes('undefined') || msg.includes('wasm') || msg.includes('initAsync')) {
      console.log('[E2EE] WASM crypto not available in this build — unencrypted only');
    } else {
      console.warn('[E2EE] Failed to initialize:', e);
    }
    return false;
  }
}

export async function enableE2EEForRoom(mx: MatrixClient, roomId: string): Promise<boolean> {
  try {
    const room = mx.getRoom(roomId);
    if (!room) return false;
    if (room.getEncryptionTargetAlgorithm()) return true;

    await mx.sendStateEvent(
      roomId,
      'm.room.encryption',
      { algorithm: 'm.megolm.v1.aes-sha2' },
      ''
    );
    return true;
  } catch (e) {
    console.warn('[E2EE] Failed to enable encryption:', e);
    return false;
  }
}

export function isRoomEncrypted(room: any): boolean {
  return !!room?.getEncryptionTargetAlgorithm();
}
