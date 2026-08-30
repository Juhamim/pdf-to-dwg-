import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@vectorcad/shared-types': path.resolve(__dirname, '../../packages/shared-types/src'),
      '@vectorcad/cad-geometry': path.resolve(__dirname, '../../packages/cad-geometry/src'),
      '@vectorcad/cad-core': path.resolve(__dirname, '../../packages/cad-core/src'),
      '@vectorcad/cad-dxf': path.resolve(__dirname, '../../packages/cad-dxf/src'),
      '@vectorcad/pdf-engine': path.resolve(__dirname, '../../packages/pdf-engine/src'),
      '@vectorcad/ocr-engine': path.resolve(__dirname, '../../packages/ocr-engine/src'),
      '@vectorcad/recognition-engine': path.resolve(__dirname, '../../packages/recognition-engine/src'),
      '@vectorcad/rendering-engine': path.resolve(__dirname, '../../packages/rendering-engine/src'),
      '@vectorcad/ui': path.resolve(__dirname, '../../packages/ui/src'),
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: path.resolve(__dirname, 'index.html'),
      },
    },
  },
});
