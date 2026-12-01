import crypto from 'node:crypto';
import { db } from './db.js';

export const newId = () => `msg_${crypto.randomBytes(6).toString('hex')}`;

function record({ channel, to, subject, body, provider, status, error }) {
  db.prepare(
    `INSERT INTO messages (id, channel, to_address, subject, body, provider, status, error, created_at)
     VALUES (?,?,?,?,?,?,?,?,?)`,
  ).run(newId(), channel, to || '', subject || '', body, provider, status, error || null, new Date().toISOString());
}

/**
 * EmailJS REST API — no server, free tier, and the template ids live in .env.
 * Docs: https://www.emailjs.com/docs/rest-api/send/
 */
export async function notifyEmail({ to, subject, body }) {
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;
  if (!to) return;
  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
    record({ channel: 'email', to, subject, body, provider: 'outbox', status: 'logged' });
    return;
  }
  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        accessToken: EMAILJS_PRIVATE_KEY,
        template_params: { to_email: to, subject, message: body },
      }),
    });
    const text = await res.text();
    record({
      channel: 'email', to, subject, body, provider: 'emailjs',
      status: res.ok ? 'sent' : 'failed', error: res.ok ? null : text.slice(0, 300),
    });
  } catch (err) {
    record({ channel: 'email', to, subject, body, provider: 'emailjs', status: 'failed', error: String(err.message) });
  }
}

/**
 * TextBee SMS gateway (free, self-hostable, Android phone as modem).
 * Docs: https://textbee.dev
 */
export async function notifySms({ to, body }) {
  const { TEXTBEE_API_KEY, TEXTBEE_DEVICE_ID } = process.env;
  const phone = String(to || '').replace(/[^\d+]/g, '');
  if (!phone) return;
  if (!TEXTBEE_API_KEY || !TEXTBEE_DEVICE_ID) {
    record({ channel: 'sms', to: phone, body, provider: 'outbox', status: 'logged' });
    return;
  }
  try {
    const res = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${TEXTBEE_DEVICE_ID}/send-sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': TEXTBEE_API_KEY },
      body: JSON.stringify({ recipients: [phone], message: body }),
    });
    const text = await res.text();
    record({
      channel: 'sms', to: phone, body, provider: 'textbee',
      status: res.ok ? 'sent' : 'failed', error: res.ok ? null : text.slice(0, 300),
    });
  } catch (err) {
    record({ channel: 'sms', to: phone, body, provider: 'textbee', status: 'failed', error: String(err.message) });
  }
}
