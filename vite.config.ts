import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin } from 'vite';

const BUILD_ID = `${Date.now().toString(36)}`;

function emitVersionJsonPlugin(): Plugin {
  return {
    name: 'emit-version-json',
    apply: 'build',
    writeBundle(options) {
      const outDir = options.dir || path.resolve(__dirname, 'dist');
      const versionPayload = JSON.stringify({ version: BUILD_ID }, null, 2);
      try {
        fs.writeFileSync(
          path.join(outDir, 'version.json'),
          versionPayload,
          'utf-8'
        );
      } catch {
        // Ignore if directory is unavailable
      }
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss(), emitVersionJsonPlugin()],
  define: {
    __APP_BUILD_ID__: JSON.stringify(command === 'build' ? BUILD_ID : 'dev'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: process.env.DISABLE_HMR !== 'true',
  },
}));
