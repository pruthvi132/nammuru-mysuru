import 'server-only'
import { render } from './templates'

// Transactional email through Resend (resend.com). Set in Vercel:
//   RESEND_API_KEY — the API key (required; without it nothing is sent and callers are told it was skipped)
//   EMAIL_FROM     — the sender, on a domain verified in Resend (default: Namma Mysuru <hello@nammamysuru.co.in>)
//   EMAIL_REPLY_TO — optional: where replies go
// Every caller only needs to know whether a message was sent or skipped.

export type SendResult = { ok?: boolean; skipped?: boolean; error?: string }

const FROM = process.env.EMAIL_FROM || 'Namma Mysuru <hello@nammamysuru.co.in>'

/** True when email is set up (the admin page says so next to ACCEPT). */
export const emailReady = () => !!process.env.RESEND_API_KEY

/** Send a transactional email by template name (templates.ts). */
export async function sendTemplate(to: string, template: string, variables: Record<string, string>): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY
  if (!key || !to) return { skipped: true }
  const mail = render(template, variables)
  if (!mail) return { skipped: true, error: `no template ${template}` }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: FROM,
      to: [to],
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
    }),
  })
  if (res.ok) return { ok: true }
  const why = await res.text().catch(() => '')
  console.error('[email]', template, res.status, why.slice(0, 300))
  return { ok: false, error: `${res.status}` }
}
