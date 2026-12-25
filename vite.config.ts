import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { VITE_API_BASE_URL, API_PROXY_TARGET, VITE_USE_MOCK } = loadEnv(mode, process.cwd(), ['VITE_', 'API_'])
  return {
    plugins: [
      react(),
      VITE_USE_MOCK === 'true' && {
        name: 'copy-mock-assets',
        apply: 'build',
        generateBundle() {
          for (const name of readdirSync('mock').filter((file) => file.endsWith('.json'))) {
            const fileName = `mock/${name}`
            this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) })
          }
        },
      },
    ],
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
