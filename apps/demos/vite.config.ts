import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@lenu/ledger': fileURLToPath(new URL('../../packages/ledger/src', import.meta.url)),
      '@lenu/presets': fileURLToPath(new URL('../../packages/presets/src', import.meta.url)),
    },
  },
  server: { port: 5182 },
});
