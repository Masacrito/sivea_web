import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import vueDevTools from 'vite-plugin-vue-devtools'

// En desarrollo, Vite reenvía /api y /sanctum a Laravel (php artisan serve en :8010, puerto propio para no chocar con otros proyectos).
// Así el panel y la API comparten origen, como en producción detrás de Caddy, y la
// cookie de sesión de Sanctum funciona sin CORS.
const API = process.env.VITE_PROXY_API ?? 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [vue(), tailwindcss(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': { target: API },
      '/sanctum': { target: API },
      // Evidencias firmadas cuando se usa el disco local en lugar de MinIO
      '/storage': { target: API },
    },
  },
})
