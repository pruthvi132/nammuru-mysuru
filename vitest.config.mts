import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// the same import aliases as tsconfig.json, so tests can load game modules that use them
export default defineConfig({
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
