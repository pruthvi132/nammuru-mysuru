// Where the city's static files live, and whether this is the hosted build.
//   Next.js site (Vercel): files come from /public, the social layer is Supabase.
//   Hosted build (web/, Vite, published on Claude): models are artifact assets, sounds are MP3, and the
//   social layer is Claude sign-in (src/game/nammuru/). Vite fills these in; Next leaves them unset.

const parse = (s: string | undefined): Record<string, string> => {
  try {
    return s ? JSON.parse(s) : {}
  } catch {
    return {}
  }
}

const MODEL_MAP = parse(process.env.NAMMURU_MODEL_MAP)

/** A model's address: the hosted build's asset url, or the /public path. */
export const modelUrl = (path: string) => MODEL_MAP[path] ?? path

export const SFX_BASE = process.env.NAMMURU_SFX_BASE || '/audio/sfx/'
export const SFX_EXT = process.env.NAMMURU_SFX_EXT || 'm4a'

/** True in the hosted build (Claude sign-in, db, live room). */
export const HOSTED = process.env.NAMMURU_HOSTED === '1'

/**
 * A file from /public (a logo, say). The hosted page is served under a path of its own, so there it's relative;
 * on the site it stays as written.
 */
export const fileUrl = (path: string) => (HOSTED && path.startsWith('/') ? `.${path}` : path)
