// Keep only what the hosted page serves: models live in the artifact's assets, sounds are MP3.
import { rmSync, readdirSync } from 'node:fs'
import path from 'node:path'
const out = path.resolve(import.meta.dirname, '..', 'dist-web')
rmSync(path.join(out, 'models'), { recursive: true, force: true })
for (const f of readdirSync(path.join(out, 'audio/sfx'))) if (!f.endsWith('.mp3')) rmSync(path.join(out, 'audio/sfx', f))
rmSync(path.join(out, 'audio/CREDITS.md'), { force: true })
