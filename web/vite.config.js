import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  // The engine lives in ../re (shared with the CLI), outside this folder.
  server: { fs: { allow: ['..'] } },
});
