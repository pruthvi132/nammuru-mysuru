// Every email the site sends: a subject and a few short paragraphs, filled from the variables each caller passes
// ({NAME}, {LINK}…). Plain words, no tracking, one button. Sent by send.ts.

export type Template = {
  subject: string
  /** Paragraphs, in order. */
  body: string[]
  /** The one button. */
  button: string
}

export const TEMPLATES: Record<string, Template> = {
  applicationReceived: {
    subject: 'We got your Namma Mysuru application',
    body: [
      'Hi {NAME},',
      'Thanks for applying to move into Namma Mysuru. Every application is read by hand, and we’ll email you as soon as yours has been looked at.',
      'Until then the city is open to walk around.',
    ],
    button: 'Walk the city',
  },
  applicationApproved: {
    subject: 'You’re in. Welcome to Namma Mysuru',
    body: [
      'Hi {NAME},',
      'You’re in. Your resident card is live, so you now stand in the city where people can find you, wave, and ask to meet.',
      'Sign in with this email address (we’ll send you a one-time code) and you’ll be there.',
      'You also have {INVITES} invites to bring in people you’d like to see around.',
    ],
    button: 'Sign in and move in',
  },
  connectRequest: {
    subject: '{SENDER_FIRST} wants to {VERB} with you',
    body: ['{SENDER} wants to {VERB} with you on Namma Mysuru.', '{NOTE}', 'Say yes or no from your connections.'],
    button: 'See the request',
  },
  connectMatch: {
    subject: '{SENDER} said yes',
    body: ['{SENDER} said yes to {VERB}. You can message each other now.'],
    button: 'Say hello',
  },
  chatMessage: {
    subject: '{SENDER_FIRST} sent you {COUNT}',
    body: ['{SENDER} sent you {COUNT} on Namma Mysuru.'],
    button: 'Read it',
  },
  inviteWelcome: {
    subject: '{INVITER} brought you into Namma Mysuru',
    body: [
      'Hi {NAME},',
      '{INVITER} invited you, so you’re already in: your resident card is live in the city.',
      'You have {INVITES} invites of your own to pass on.',
    ],
    button: 'Go to the city',
  },
  inviteJoined: {
    subject: '{INVITEE} moved in with your invite',
    body: ['Hi {NAME},', '{INVITEE} ({ROLE}) used your invite and is now in the city. Go and say hello.'],
    button: 'Find them',
  },
}

const fill = (s: string, v: Record<string, string>) => s.replace(/\{([A-Z_]+)\}/g, (_, k: string) => v[k] ?? '')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The email for `name`, filled in: subject, plain text, and a simple HTML version. */
export function render(name: string, v: Record<string, string>) {
  const t = TEMPLATES[name]
  if (!t) return null
  const paras = t.body.map((p) => fill(p, v).trim()).filter(Boolean)
  const link = v.LINK ?? ''
  const subject = fill(t.subject, v)
  const text = `${[...paras, link ? `${t.button}: ${link}` : ''].filter(Boolean).join('\n\n')}\n\n—\nNamma Mysuru · nammamysuru.co.in`
  const html = `<!doctype html><html><body style="margin:0;background:#F4EBDD;padding:24px 12px;font-family:Georgia,'Times New Roman',serif;color:#2B1F1A">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFF9F0;border-top:6px solid #8A5530">
<tr><td style="padding:28px 28px 8px;font:800 italic 22px Arial,Helvetica,sans-serif;letter-spacing:0.02em;color:#8A5530">NAMMA MYSURU</td></tr>
<tr><td style="padding:8px 28px 4px;font-size:16px;line-height:1.55">
${paras.map((p) => `<p style="margin:0 0 14px">${esc(p)}</p>`).join('\n')}
</td></tr>
${link ? `<tr><td style="padding:6px 28px 28px"><a href="${esc(link)}" style="display:inline-block;background:#8A5530;color:#FFF6E5;text-decoration:none;font:700 15px Arial,Helvetica,sans-serif;letter-spacing:0.04em;padding:12px 20px">${esc(t.button)}</a></td></tr>` : ''}
<tr><td style="padding:14px 28px 22px;border-top:1px solid #EADCC8;font:13px Arial,Helvetica,sans-serif;color:#8C7A6B">A walkable Mysuru, with the people in it · <a href="https://www.nammamysuru.co.in" style="color:#8C7A6B">nammamysuru.co.in</a></td></tr>
</table></td></tr></table></body></html>`
  return { subject, text, html }
}
