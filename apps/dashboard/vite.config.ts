import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },

  build: {
    outDir: path.resolve(__dirname, '../server/public'),
    emptyOutDir: true,
  },
})
