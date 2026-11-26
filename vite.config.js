import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks: id => id.includes('/node_modules/three/') ? 'three' : undefined,
      },
    },
    // The Three.js renderer and the bloom passes are a single cacheable chunk.
    chunkSizeWarningLimit: 600,
  },
});
