const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  projectRoot: __dirname,
  watchFolders: [
    path.resolve(__dirname, '../packages/asphalon-shared'),
  ],
  resolver: {
    // Stub out modules that are not available in React Native.
    // @tensorflow/tfjs ships a Node.js build (tf.node.js) that conditionally requires
    // these at runtime only when IS_NODE is true — which it isn't in RN. Metro still
    // needs to resolve them at bundle time, so we return empty stubs.
    resolveRequest: (context, moduleName, platform) => {
      const EMPTY_STUBS = new Set([
        // Node built-ins referenced by @tensorflow/tfjs's Node bundle
        'fs',
        'path',
        'util',
        'crypto',
        'os',
        'stream',
        'http',
        'https',
        'zlib',
        'child_process',
        // node-fetch used by tfjs Node bundle — RN has its own fetch global
        'node-fetch',
        // expo-asset used by @tensorflow/tfjs-react-native/bundle_resource_io — not used
        'expo-asset',
        // expo-gl/expo-camera used by @tensorflow/tfjs-react-native — not used in Asphalon
        'expo-gl',
        'expo-camera',
        // matrix-sdk-crypto-wasm requires Metro .wasm asset bundling + a custom
        // fetch-based WASM loader. Not wired up yet — stub so Metro doesn't choke
        // on import.meta (ESM) or .wasm requires. E2EE deferred to Build 7.
        '@matrix-org/matrix-sdk-crypto-wasm',
      ]);

      if (EMPTY_STUBS.has(moduleName)) {
        return { type: 'empty' };
      }

      // Explicit resolution for problematic modules
      const moduleResolutions = {
        'invariant': path.resolve(__dirname, 'node_modules/invariant/browser.js'),
        'i18next': path.resolve(__dirname, 'node_modules/i18next/dist/esm/i18next.js'),
      };

      if (moduleResolutions[moduleName]) {
        return {
          type: 'sourceFile',
          filePath: moduleResolutions[moduleName],
        };
      }

      // react-native-iap v12 exports `./types` but ships `./types/index.ts` in a directory.
      // Metro fails to resolve the barrel unless we catch the error and retry with `/index`.
      try {
        return context.resolveRequest(context, moduleName, platform);
      } catch (err) {
        if (
          err.message &&
          err.message.includes('react-native-iap') &&
          moduleName.endsWith('/types')
        ) {
          return context.resolveRequest(context, moduleName + '/index', platform);
        }
        throw err;
      }
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
