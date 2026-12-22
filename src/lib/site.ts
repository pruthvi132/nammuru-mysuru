// The public face of the site: its address, name and what search engines may do with it.
// Server-side only where it matters (VERCEL_ENV isn't sent to the browser).

/** The one address search engines should know. Every other host (dev, previews, *.vercel.app) is noindex. */
export const SITE_URL = 'https://www.nammamysuru.co.in'

/** The review queue lives on its own subdomain (src/proxy.ts): production, dev (staging data), and local (admin.localhost). */
export const ADMIN_HOSTS = ['admin.nammamysuru.co.in', 'admin.localhost']

/** The game this page belongs to (browser only): admin.x → x, dev.admin.x → dev.x (same scheme and port), else this origin. */
export function gameOrigin() {
  const { hostname: h, protocol, port } = window.location
  if (!ADMIN_HOSTS.includes(h)) return window.location.origin
  return `${protocol}//${h.replace(/^(dev\.)?admin\./, '$1')}${port ? `:${port}` : ''}`
}

/** The public sites' hosts, where /admin doesn't exist. */
export const PUBLIC_HOSTS = ['nammamysuru.co.in', 'www.nammamysuru.co.in', 'nammuru-mysuru.vercel.app']

export const SITE_NAME = 'Namma Mysuru'

export const SITE_TITLE = 'Namma Mysuru — walk Mysuru before you arrive, meet who’s here when you do'

export const SITE_DESCRIPTION =
  'A 3D Mysuru you can walk: the palace, Gokulam, Devaraja Market, Kukkarahalli and Chamundi Hill. Every place is real, with its story, a map, tickets and places to stay. The people are real too: see who’s in town, what they’re working on, and say hi.'

/** Google Analytics 4 measurement ID, e.g. 'G-XXXXXXXXXX'. Empty: no analytics. Loads only on production (see ANALYTICS_ON). */
export const GA_ID = ''

/**
 * True only on the Vercel production deployment (SITE_URL). Dev, previews and local
 * are never indexed and never send analytics. Read at build time; Vercel sets VERCEL_ENV itself.
 */
export const IS_PRODUCTION = process.env.VERCEL_ENV === 'production'

export const ANALYTICS_ON = IS_PRODUCTION && !!GA_ID

/** This city's source code (AGPL-3.0). Linked from the pause menu. */
/** What a shared link says (WhatsApp, X, LinkedIn…), under a real night-time frame of the palace's north gate (app/opengraph-image.jpg).
 *  WhatsApp chats show only the photo, the title and the address for a big preview, so the title carries the pitch on
 *  its own (two lines at most); the description shows in Status, small previews and other apps, and WhatsApp asks for
 *  80 characters or fewer. The tab title and search snippet stay plain (SITE_TITLE, SITE_DESCRIPTION). */
export const SHARE_TITLE = 'This isn’t a video. It’s Mysuru in 3D, and you can walk it.'
export const SHARE_DESCRIPTION = 'The palace lit up, a Mylari dose, Chamundi Hill. Free in your browser, no app.'
export const SOURCE_URL = 'https://github.com/pruthvi132/nammuru-mysuru'
