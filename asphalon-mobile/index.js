// ABSOLUTE FIRST: polyfills before any other import
import 'react-native-get-random-values';
import { Buffer } from 'buffer';
global.Buffer = Buffer;
if (!global.process) global.process = {};
if (!global.process.env) global.process.env = {};
global.process.env.NODE_ENV = __DEV__ ? 'development' : 'production';

// Register WebRTC globals so RTCPeerConnection is available globally
import { registerGlobals } from 'react-native-webrtc';
registerGlobals();

// Polyfill MediaStream track methods to return proper Arrays for Hermes.
// matrix-js-sdk iterates tracks with for...of; react-native-webrtc may return
// a non-standard iterable that Hermes rejects with "iterator method is not callable".
if (typeof MediaStream !== 'undefined') {
  ['getTracks', 'getAudioTracks', 'getVideoTracks'].forEach(method => {
    const orig = MediaStream.prototype[method];
    if (orig) {
      MediaStream.prototype[method] = function() {
        const result = orig.call(this);
        return Array.isArray(result) ? result : Array.from(result);
      };
    }
  });
}

// Stub AudioContext — matrix-js-sdk CallFeed tries to measure volume with it.
// React Native/Hermes doesn't have it; stub prevents the call from aborting.
if (typeof global.AudioContext === 'undefined') {
  const noopAnalyser = () => ({
    connect: () => {}, disconnect: () => {},
    fftSize: 2048, frequencyBinCount: 1024,
    getByteFrequencyData: () => {},
  });
  const noopNode = () => ({ connect: () => {}, disconnect: () => {} });
  global.AudioContext = function AudioContext() {
    return {
      createAnalyser: noopAnalyser,
      createMediaStreamSource: noopNode,
      createGain: () => ({ connect: () => {}, disconnect: () => {}, gain: { value: 1 } }),
      createScriptProcessor: () => ({
        connect: () => {}, disconnect: () => {},
        addEventListener: () => {}, removeEventListener: () => {},
      }),
      destination: {},
      sampleRate: 48000,
      state: 'running',
      close: () => Promise.resolve(),
      resume: () => Promise.resolve(),
      suspend: () => Promise.resolve(),
    };
  };
  global.webkitAudioContext = global.AudioContext;
}

// Patch global fetch to strip trailing /? on iOS
const originalFetch = global.fetch;
global.fetch = function (input, init) {
  let url;
  if (typeof input === 'string') url = input;
  else if (input && typeof input === 'object' && input.url) url = input.url;
  if (url) {
    const cleanUrl = url.replace(/\/\?$/, '').replace(/\?$/, '');
    if (cleanUrl !== url) return originalFetch.call(this, cleanUrl, init);
  }
  return originalFetch.call(this, input, init);
};

import { AppRegistry, Alert, NativeModules } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Catch fatal runtime JS errors (event handlers, async callbacks, etc.) that
// React's ErrorBoundary cannot intercept. Show a native Alert so the user can
// restart even if the React tree is broken.
const _prevGlobalHandler = ErrorUtils.getGlobalHandler?.();
ErrorUtils.setGlobalHandler((error, isFatal) => {
  console.error('[GlobalError]', error?.message, 'fatal:', isFatal);
  if (isFatal) {
    Alert.alert(
      'App Error',
      'Something went wrong. Tap Restart to recover.',
      [{ text: 'Restart', onPress: () => NativeModules.DevSettings?.reload?.() }],
      { cancelable: false },
    );
  }
  _prevGlobalHandler?.(error, isFatal);
});

AppRegistry.registerComponent(appName, () => App);
