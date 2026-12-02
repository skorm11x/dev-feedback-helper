import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Resolve the package straight to source for local development.
      // After `npm publish`, consumers would install `@skorm11x/dev-feedback-banner` instead.
      '@skorm11x/dev-feedback-banner': path.resolve(__dirname, '../src/index.ts'),
      // Force single React instance
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
    },
  },
  // Ensure Vite doesn't try to optimize the lib as a pre-bundled dependency
  optimizeDeps: {
    exclude: ['@skorm11x/dev-feedback-banner'],
  },
});
