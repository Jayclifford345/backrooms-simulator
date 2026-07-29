import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** The authoritative sim server. See src/server/main.ts. */
const SIM_PORT = Number(process.env.SIM_PORT ?? 8787);

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5273,
    proxy: {
      // The viewer connects to /ws; the sim server owns the world.
      '/ws': { target: `ws://localhost:${SIM_PORT}`, ws: true, rewrite: (p) => p },
      '/api': { target: `http://localhost:${SIM_PORT}`, changeOrigin: true },
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
