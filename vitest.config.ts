import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.test.ts', '**/*.test.tsx'],
    exclude: ['node_modules', 'dist'],
    coverage: {
      provider: 'v8',
      include: ['packages/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.d.ts'],
    },
  },
  resolve: {
    alias: {
      '@vectorcad/shared-types': path.resolve(__dirname, 'packages/shared-types/src'),
      '@vectorcad/cad-geometry': path.resolve(__dirname, 'packages/cad-geometry/src'),
      '@vectorcad/cad-core/src': path.resolve(__dirname, 'packages/cad-core/src'),
      '@vectorcad/cad-core': path.resolve(__dirname, 'packages/cad-core/src'),
      '@vectorcad/cad-dxf': path.resolve(__dirname, 'packages/cad-dxf/src'),
      '@vectorcad/pdf-engine': path.resolve(__dirname, 'packages/pdf-engine/src'),
      '@vectorcad/ocr-engine': path.resolve(__dirname, 'packages/ocr-engine/src'),
      '@vectorcad/recognition-engine': path.resolve(__dirname, 'packages/recognition-engine/src'),
      '@vectorcad/rendering-engine': path.resolve(__dirname, 'packages/rendering-engine/src'),
      '@vectorcad/ui': path.resolve(__dirname, 'packages/ui/src'),
    },
  },
});
