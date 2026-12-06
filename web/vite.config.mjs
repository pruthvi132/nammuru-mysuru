// The hosted build: the same city as plain files, published as a Claude artifact.
// npm run build:web → dist-web/ (models are uploaded once as artifact assets: web/assets.json)
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const r = (p) => path.resolve(import.meta.dirname, '..', p)
const assets = readFileSync(r('web/assets.json'), 'utf8')

export default defineConfig({
  root: r('web'),
  base: './',
  publicDir: r('public'),
  resolve: { alias: { '@': r('src'), '@shared': r('shared') } },
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.SUPABASE_URL': '""',
    'process.env.SUPABASE_PUBLISHABLE_KEY': '""',
    'process.env.NEXT_PUBLIC_REALTIME_URL': '""',
    'process.env.VERCEL_ENV': '"preview"',
    'process.env.NAMMURU_HOSTED': '"1"',
    'process.env.NAMMURU_SFX_BASE': '"./audio/sfx/"',
    'process.env.NAMMURU_SFX_EXT': '"mp3"',
    'process.env.NAMMURU_MODEL_MAP': JSON.stringify(assets),
  },
  esbuild: { jsx: 'automatic' },
  build: { outDir: r('dist-web'), emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 6000 },
  logLevel: 'error',
})
