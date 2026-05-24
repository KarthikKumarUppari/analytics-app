import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        // Suppress error logging when backend is not running
        configure: (proxy) => {
          proxy.on('error', (err) => {
            // Silently ignore connection refused errors
          })
        },
      },
      '/socket.io': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        ws: true,
        // Suppress WebSocket proxy errors
        configure: (proxy) => {
          proxy.on('error', (err) => {
            // Silently ignore - backend not running
          })
        },
      },
    },
  },
})
