const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/*
 * Each folder in `src/` has one job, and these rules keep it that way.
 * To swap the map, the storage or the search, you only change one folder.
 * See "Where things live" in CLAUDE.md.
 */
const mapLibrary = {
  group: ['maplibre-gl', '@maplibre/*'],
  message: 'Only src/map may use MapLibre. Import from "@/map" instead.',
};
const storageLibrary = {
  group: ['@react-native-async-storage/*'],
  message: 'Only src/storage may save or load data. Import from "@/storage" instead.',
};
const anythingOutsideTrips = {
  group: ['react', 'react-*', 'expo', 'expo-*', '../*', '@/*', '!@/trips'],
  message: 'src/trips is plain functions: no screens, storage, maps or other folders.',
};

const browserStorage = ['localStorage', 'sessionStorage', 'indexedDB'].map((name) => ({
  name,
  message: 'Only src/storage may save or load data. Import from "@/storage" instead.',
}));
const network = {
  name: 'fetch',
  message: 'Only src/search may call the network. Import from "@/search" instead.',
};

const banImports = (...patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });
const banGlobals = (...globals) => ({
  'no-restricted-globals': ['error', { globals, checkGlobalObject: true }],
});

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*', 'public/maplibre-gl-worker.mjs']),
  expoConfig,

  // The rule for every folder, then the folders that get an exception.
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { ...banImports(mapLibrary, storageLibrary), ...banGlobals(...browserStorage, network) },
  },
  { files: ['src/map/**/*.{ts,tsx}'], rules: banImports(storageLibrary) },
  {
    files: ['src/storage/**/*.{ts,tsx}'],
    rules: { ...banImports(mapLibrary), ...banGlobals(network) },
  },
  { files: ['src/search/**/*.{ts,tsx}'], rules: banGlobals(...browserStorage) },

  // Trip rules are stricter: later, other code has to be able to rely on them alone.
  {
    files: ['src/trips/**/*.{ts,tsx}'],
    rules: banImports(mapLibrary, storageLibrary, anythingOutsideTrips),
  },
]);
