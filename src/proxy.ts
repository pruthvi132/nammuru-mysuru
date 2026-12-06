import { NextResponse, type NextRequest } from 'next/server'
import { ADMIN_HOSTS, PUBLIC_HOSTS } from '@/lib/site'

// The review queue at admin.<your domain> (see ADMIN_HOSTS in src/lib/site.ts), and
// admin.localhost:3000 locally (browsers send *.localhost to this machine)
// (CLAUDE.md "SEO + ANALYTICS" / 5E-B):
// - on an admin host, / is the admin page and the API works as usual; everything else goes to /.
// - on the public sites, /admin is the review queue too (see below), never indexed.
// - previews (no admin subdomain) and localhost keep /admin too.
// The admin page's data is guarded in the database (is_admin()), not here: this only decides addresses.

const noindex = (res: NextResponse) => {
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}

export function proxy(req: NextRequest) {
  const host = (req.headers.get('host') ?? '').toLowerCase().split(':')[0]
  const { pathname } = req.nextUrl

  if (ADMIN_HOSTS.includes(host)) {
    if (pathname === '/') return noindex(NextResponse.rewrite(new URL('/admin', req.url)))
    if (pathname.startsWith('/api/')) return noindex(NextResponse.next())
    return noindex(NextResponse.redirect(new URL('/', req.url)))
  }

  // Nammuru Mysuru: no admin subdomain yet (a *.vercel.app address can't have one), so the review queue is
  // at /admin on the public site too. Only admins see anything there (is_admin() in the database); search engines stay out.
  if (PUBLIC_HOSTS.includes(host) && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
    return noindex(NextResponse.next())
  }

  return NextResponse.next()
}

export const config = {
  // pages and the API; not the build's files or the game's assets
  matcher: ['/((?!_next/static|_next/image|models/|audio/|.*\\.(?:svg|png|jpg|jpeg|webp|glb|gltf|woff2?|mp3|ogg)$).*)'],
}
