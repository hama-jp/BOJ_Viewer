/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('xlsx') || id.includes('file-saver') || id.includes('html2canvas')) {
            return 'export-tools';
          }
          if (id.includes('recharts') || id.includes('d3-')) {
            return 'charts';
          }
          if (id.includes('@tanstack/react-table')) {
            return 'table';
          }
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'node',
  },
  server: {
    port: 8080,
    host: true,
    proxy: {
      '/api/boj': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
