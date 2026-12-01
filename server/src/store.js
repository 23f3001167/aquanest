import crypto from 'node:crypto';
import { notifyEmail, notifySms } from './notify.js';
import { db } from './db.js';

export const publicUser = (u) =>
  u && {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    dealerStatus: u.dealer_status,
    businessName: u.business_name,
    gstin: u.gstin,
    city: u.city,
    referralCode: u.referral_code,
    createdAt: u.created_at,
  };

export const findUserByEmail = (email) =>
  db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)').get(email);

export const findUserById = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id);

export const makeReferralCode = (name) => {
  const base = String(name || 'AQUA').replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'AQUA';
  return `${base}${String(Math.floor(1000 + Math.random() * 9000))}`;
};

export const newId = (prefix) => `${prefix}_${crypto.randomBytes(8).toString('hex')}`;

export function pushNotification(userId, title, body, kind = 'order') {
  const id = newId('ntf');
  db.prepare(
    'INSERT INTO notifications (id, user_id, title, body, kind, created_at) VALUES (?,?,?,?,?,?)',
  ).run(id, userId, title, body, kind, new Date().toISOString());
  return id;
}

export function adminIds() {
  return db.prepare("SELECT id FROM users WHERE role = 'admin'").all().map((r) => r.id);
}

/** Fan out one notification to every admin account. */
export function notifyAdmins(title, body, kind = 'admin') {
  adminIds().forEach((id) => pushNotification(id, title, body, kind));
}

/**
 * Fire the channels that have credentials configured. Without keys the message
 * is still written to the outbox so the flow is visible end to end.
 */
export async function dispatchOrderMessages({ user, order, lines }) {
  const itemList = lines.map((l) => `${l.name} × ${l.qty}`).join(', ');
  await notifyEmail({
    to: user.email,
    subject: `AquaNest order ${order.number} confirmed`,
    body:
      `Hi ${user.name},\n\nThanks for your order ${order.number}.\n${itemList}\n\n` +
      `Total: ₹${order.total.toLocaleString('en-IN')}\nPayment: ${order.payment_method.toUpperCase()} (${order.payment_status})\n\n` +
      'You can track this order in the app under Orders. For help, reply to this email.\n\n— Team AquaNest',
  });
  await notifySms({
    to: user.phone,
    body: `AquaNest: Order ${order.number} confirmed. Total Rs.${order.total}. Track it in the app.`,
  });
}
