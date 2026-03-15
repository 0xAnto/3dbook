import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '3dbook': resolve(__dirname, '../src/index.ts'),
    },
  },
});
