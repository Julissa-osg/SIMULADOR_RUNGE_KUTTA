import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './SIMULADOR_RUNGE_KUTTA/',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
