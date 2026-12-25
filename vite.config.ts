import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { VITE_API_BASE_URL, API_PROXY_TARGET } = loadEnv(mode, process.cwd(), ['VITE_', 'API_'])
  return {
    plugins: [react()],
    server: {
      proxy: VITE_API_BASE_URL.startsWith('/') && API_PROXY_TARGET
        ? { [VITE_API_BASE_URL]: API_PROXY_TARGET }
        : undefined,
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
