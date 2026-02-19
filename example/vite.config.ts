import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Direct link to source
      'dev-feedback-banner': path.resolve(__dirname, '../src/index.ts'),
      // Force single React instance
      'react': path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
    },
  },
  // Ensure Vite doesn't try to optimize the lib as a pre-bundled dependency
  optimizeDeps: {
    exclude: ['dev-feedback-banner'],
  },
});