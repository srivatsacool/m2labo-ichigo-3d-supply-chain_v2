import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  output: 'server',
  adapter: cloudflare({
    imageService: 'passthrough',
    platformProxy: {
      enabled: false,
    },
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve('./src'),
        '@config': path.resolve('./config'),
      },
    },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 950,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three/')) return 'three-core';
            if (id.includes('@react-three/postprocessing') || id.includes('node_modules/postprocessing')) {
              return 'postprocessing';
            }
            if (id.includes('@react-three/fiber') || id.includes('@react-three/drei')) {
              return 'r3f-drei';
            }
            if (id.includes('@phosphor-icons') || id.includes('qrcode.react') || id.includes('gsap') || id.includes('zustand')) {
              return 'ui-vendor';
            }
          },
        },
      },
    },
  },
});
