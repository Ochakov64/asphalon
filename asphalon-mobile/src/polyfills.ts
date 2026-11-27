// Polyfills for React Native / Hermes
// This file must be imported FIRST before any other imports
// registerGlobals() from react-native-webrtc must be called BEFORE this file

// React Native exposes `global` but TypeScript doesn't know about it
declare const global: any;

// matrix-js-sdk's supportsMatrixCall() checks `typeof window`, `typeof document`,
// and `window.RTCPeerConnection`. React Native has none of these.
// react-native-webrtc's registerGlobals() sets RTCPeerConnection etc. on `global`.
// Bridge them so the SDK finds them.
if (typeof global !== 'undefined') {
  if (typeof global.window === 'undefined') {
    global.window = global;
  }
  if (typeof global.document === 'undefined') {
    global.document = { createElement: () => ({}) };
  }
  // navigator already exists in RN but ensure mediaDevices is visible
  if (typeof global.navigator !== 'undefined' && global.navigator.mediaDevices) {
    // already set by registerGlobals — nothing to do
  }
}

// Polyfill Promise.withResolvers (ES2024 feature not in Hermes)
// matrix-js-sdk v38+ requires this
if (typeof (Promise as any).withResolvers !== 'function') {
  (Promise as any).withResolvers = function <T>() {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: any) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };

}

// Polyfill for crypto.getRandomValues if not available
if (typeof global !== 'undefined') {
  if (!(global as any).crypto) {
    (global as any).crypto = {
      getRandomValues: (arr: Uint8Array) => {
        for (let i = 0; i < arr.length; i++) {
          arr[i] = Math.floor(Math.random() * 256);
        }
        return arr;
      },
    };

  } else if (!(global as any).crypto.getRandomValues) {
    (global as any).crypto.getRandomValues = (arr: Uint8Array) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    };

  }
}

export {};
