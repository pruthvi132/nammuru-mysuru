import { admin, json, secretKeyShape } from '@/lib/server/supabaseAdmin'

// Is the server set up? Says what's wrong without showing any key: open /api/health after a deploy.
//   secretKey — 'ok', or what's wrong with SUPABASE_SECRET_KEY in the host's settings
//   database  — 'ok' once the server can read the database with that key
export const dynamic = 'force-dynamic'

const FIX: Record<string, string> = {
  missing: 'Add SUPABASE_SECRET_KEY in your host’s environment variables, then redeploy.',
  publishable_key: 'SUPABASE_SECRET_KEY holds the publishable key. Use the secret key (sb_secret_…) from Supabase → Project Settings → API Keys.',
  not_a_secret_key: 'SUPABASE_SECRET_KEY has something other than the key in it. Paste only the sb_secret_… key, nothing else, then redeploy.',
  has_spaces: 'SUPABASE_SECRET_KEY has spaces or a line break around it. It still works, but it’s worth cleaning up.',
}

export async function GET() {
  const secretKey = secretKeyShape()
  let database = 'not tried'
  if (secretKey === 'ok' || secretKey === 'has_spaces') {
    try {
      const { error } = await admin().from('app_settings').select('key').limit(1)
      database = error ? `refused (${error.code || error.message})`.slice(0, 80) : 'ok'
    } catch (e) {
      database = `unreachable (${(e as Error)?.name ?? 'error'})`
    }
  }
  const ok = database === 'ok'
  return json({ ok, secretKey, database, url: !!process.env.SUPABASE_URL, fix: ok ? null : FIX[secretKey] ?? 'The key looks right but the database refused it. Copy the secret key again from Supabase.' }, ok ? 200 : 503)
}
