import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig(async () => ({
  plugins: [react()],

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      // 3. tell vite to ignore watching `src-tauri`
      ignored: ['**/src-tauri/**'],
    },
  },

  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@astra/core': resolve(__dirname, '../../packages/core/src'),
      '@astra/ui': resolve(__dirname, '../../packages/ui/src'),
      '@astra/ai': resolve(__dirname, '../../packages/ai/src'),
      '@astra/browser-engine': resolve(__dirname, '../../packages/browser-engine/src'),
      '@astra/extensions': resolve(__dirname, '../../packages/extensions/src'),
      '@astra/security': resolve(__dirname, '../../packages/security/src'),
      '@astra/storage': resolve(__dirname, '../../packages/storage/src'),
      '@astra/utils': resolve(__dirname, '../../packages/utils/src'),
    },
  },

  build: {
    // Tauri supports es2021
    target: process.env.TAURI_PLATFORM == 'windows' ? 'chrome105' : 'safari13',
    // don't minify for debug builds
    minify: !process.env.TAURI_DEBUG ? 'esbuild' : false,
    // produce sourcemaps for debug builds
    sourcemap: !!process.env.TAURI_DEBUG,
  },
}));