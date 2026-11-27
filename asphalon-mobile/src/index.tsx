// ABSOLUTE FIRST: Global polyfills for Matrix SDK + E2EE
import 'react-native-get-random-values';
import { Buffer } from 'buffer';

global.Buffer = Buffer;
global.process = require('process');
global.process.env.NODE_ENV = __DEV__ ? 'development' : 'production';

// Register WebRTC globals FIRST so RTCPeerConnection is available globally
import { registerGlobals } from 'react-native-webrtc';
registerGlobals();

// Import polyfills FIRST - before anything else
// polyfills.ts also sets up window/document globals needed by matrix-js-sdk WebRTC
import './polyfills';

// Register TensorFlow.js React Native backend
import '@tensorflow/tfjs-react-native';
import * as tf from '@tensorflow/tfjs';
// Warm up the backend asynchronously — do not await (non-blocking)
tf.ready().catch(() => {});

// Patch global fetch BEFORE anything else loads to fix React Native iOS trailing /? issue
declare const global: any;
const originalFetch = global.fetch;
global.fetch = function (this: unknown, input: any, init?: any) {
  let url: string | undefined;

  if (typeof input === 'string') {
    url = input;
  } else if (input && typeof input === 'object' && input.url) {
    url = input.url;
  }

  if (url) {
    // Remove trailing /? or ? that iOS networking adds
    const cleanUrl = url.replace(/\/\?$/, '').replace(/\?$/, '');
    if (cleanUrl !== url) {
      return originalFetch.call(this, cleanUrl, init);
    }
  }

  return originalFetch.call(this, input, init);
} as typeof fetch;

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from '../app.json';
import { initI18n } from './i18n';

// Initialize i18n (reads stored language from AsyncStorage, falls back to device locale)
initI18n().catch(() => {});

AppRegistry.registerComponent(appName, () => App);
