import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';
import { categories, products, findProduct } from './data/catalog.js';
import { authMiddleware, hashPassword, requireRole, signToken, verifyPassword, verifyToken } from './auth.js';
import {
  adminIds, dispatchOrderMessages, findUserByEmail, findUserById, makeReferralCode,
  newId, notifyAdmins, publicUser, pushNotification,
} from './store.js';
import { ensureSeed } from './seed.js';

ensureSeed();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Publicly readable daily Instagram creative, fetched by the Meta Graph API.
const igArtifactsDir = fileURLToPath(new URL('../../automation/artifacts/', import.meta.url));
app.use('/ig-assets', express.static(igArtifactsDir, {
  index: false,
  dotfiles: 'deny',
  setHeaders(res) { res.setHeader('Cache-Control', 'public, max-age=60'); },
}));

const now = () => new Date().toISOString();
const round = (n) => Math.round(n * 100) / 100;

/* ── pricing ─────────────────────────────────────────────────────────────── */

function priceFor(user, product) {
  const wholesale = user && (user.role === 'dealer' || user.role === 'admin');
  const approved = user?.role === 'admin' || user?.dealer_status === 'approved';
  return wholesale && approved ? product.dealerPrice : product.price;
}

function buildLines(user, items) {
  if (!Array.isArray(items) || !items.length) throw Object.assign(new Error('Your cart is empty.'), { status: 400 });
  return items.map(({ productId, qty }) => {
    const product = findProduct(productId);
    if (!product) throw Object.assign(new Error(`Unknown product: ${productId}`), { status: 400 });
    const quantity = Math.max(1, Math.min(99, Number(qty) || 1));
    if (user?.role === 'dealer' && quantity < product.moq) {
      throw Object.assign(new Error(`${product.name} has a minimum order of ${product.moq} units.`), { status: 400 });
    }
    if (quantity > product.stock) {
      throw Object.assign(new Error(`Only ${product.stock} units of ${product.name} are in stock.`), { status: 400 });
    }
    return {
      productId: product.id,
      name: product.name,
      subtitle: product.subtitle,
      photo: product.photo,
      qty: quantity,
      unitPrice: priceFor(user, product),
      lineTotal: round(priceFor(user, product) * quantity),
    };
  });
}

/* ── auth ────────────────────────────────────────────────────────────────── */

app.post('/api/auth/register', (req, res) => {
  const { name, email, phone, password, role = 'customer', businessName, gstin, city, referral } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required.' });
  if (String(password).length < 6) return res.status(400).json({ error: 'Use a password with at least 6 characters.' });
  if (findUserByEmail(email)) return res.status(409).json({ error: 'An account with this email already exists.' });

  const wantedRole = role === 'dealer' ? 'dealer' : 'customer';
  const id = newId('usr');
  const referredBy = referral ? db.prepare('SELECT id FROM users WHERE referral_code = ?').get(String(referral).toUpperCase())?.id : null;

  db.prepare(
    `INSERT INTO users (id, name, email, phone, password_hash, role, dealer_status, business_name, gstin, city, referral_code, referred_by, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(
    id, String(name).trim(), String(email).trim(), String(phone || ''), hashPassword(password),
    wantedRole, wantedRole === 'dealer' ? 'pending' : 'none',
    businessName || null, gstin || null, city || null, makeReferralCode(name), referredBy, now(),
  );

  if (wantedRole === 'dealer') {
    notifyAdmins('Dealer application received', `${name} (${email}) applied for a dealer account.`, 'dealer');
  }
  const user = findUserById(id);
  res.status(201).json({ token: signToken({ id, role: user.role }), user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = email && findUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  res.json({ token: signToken({ id: user.id, role: user.role }), user: publicUser(user) });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const user = findUserById(req.user.id);
  if (!user) return res.status(401).json({ error: 'Account not found.' });
  res.json({ user: publicUser(user) });
});

/* ── catalogue ───────────────────────────────────────────────────────────── */

function optionalUser(req) {
  const header = req.headers.authorization || '';
  const payload = header.startsWith('Bearer ') && verifyToken(header.slice(7));
  return payload ? findUserById(payload.id) : null;
}

app.get('/api/catalog', (req, res) => {
  const user = optionalUser(req);
  const { category, q, sort } = req.query;
  let list = products.map((p) => ({
    ...p,
    price: priceFor(user, p),
    mrp: p.mrp,
    dealerPrice: user?.role === 'admin' || user?.dealer_status === 'approved' ? p.dealerPrice : undefined,
  }));
  if (category && category !== 'all') list = list.filter((p) => p.category === category);
  if (q) {
    const needle = String(q).toLowerCase();
    list = list.filter((p) =>
      `${p.name} ${p.subtitle} ${p.description} ${p.type}`.toLowerCase().includes(needle));
  }
  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  res.json({ categories, count: list.length, products: list });
});

app.get('/api/products/:id', (req, res) => {
  const user = optionalUser(req);
  const product = findProduct(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json({
    product: {
      ...product,
      price: priceFor(user, product),
      dealerPrice: user?.role === 'admin' || user?.dealerStatus === 'approved' ? product.dealerPrice : undefined,
    },
    related: products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)
      .map((p) => ({ ...p, price: priceFor(user, p) })),
  });
});

/* ── dealer ──────────────────────────────────────────────────────────────── */

app.post('/api/dealer/apply', authMiddleware, (req, res) => {
  const { businessName, gstin, city, phone } = req.body || {};
  if (!businessName || !city) return res.status(400).json({ error: 'Business name and city are required.' });
  db.prepare(
    `UPDATE users SET business_name = ?, gstin = ?, city = ?, phone = COALESCE(NULLIF(?, ''), phone),
       role = 'dealer', dealer_status = 'pending' WHERE id = ?`,
  ).run(businessName, gstin || null, city, phone || '', req.user.id);
  notifyAdmins('Dealer application received', `${businessName} (${city}) applied for wholesale access.`, 'dealer');
  res.json({ user: publicUser(findUserById(req.user.id)) });
});

/* ── orders ──────────────────────────────────────────────────────────────── */

function nextOrderNumber() {
  const year = new Date().getFullYear();
  const row = db.prepare('SELECT COUNT(*) AS n FROM orders').get();
  return `AN-${year}-${String(Number(row.n) + 1).padStart(4, '0')}`;
}

app.post('/api/orders', authMiddleware, async (req, res, next) => {
  try {
    const user = findUserById(req.user.id);
    const { items, address, paymentMethod = 'cod', note = '', referral } = req.body || {};
    if (!address?.line1 || !address?.pincode || !address?.city || !address?.phone) {
      return res.status(400).json({ error: 'A delivery address with phone, street and pin code is required.' });
    }
    if (!/^\d{6}$/.test(String(address.pincode))) {
      return res.status(400).json({ error: 'Pin code must be six digits.' });
    }
    const lines = buildLines(user, items);
    const subtotal = round(lines.reduce((s, l) => s + l.lineTotal, 0));

    let discount = 0;
    const code = referral ? String(referral).trim().toUpperCase() : null;
    if (code) {
      const owner = db.prepare('SELECT id FROM users WHERE referral_code = ?').get(code);
      if (owner && owner.id !== user.id) discount = Math.min(round(subtotal * 0.05), 750);
    }

    const freeShipAt = user.role === 'dealer' ? 25000 : 4999;
    const shipping = subtotal - discount >= freeShipAt ? 0 : user.role === 'dealer' ? 299 : 149;
    const total = round(subtotal - discount + shipping);

    const id = newId('ord');
    const number = nextOrderNumber();
    const paymentStatus = paymentMethod === 'razorpay' ? 'pending' : 'due';
    const status = 'placed';
    db.prepare(
      `INSERT INTO orders (id, number, user_id, status, subtotal, discount, shipping, total, payment_method,
        payment_status, address, items, note, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      id, number, user.id, status, subtotal, discount, shipping, total, paymentMethod,
      paymentStatus, JSON.stringify(address), JSON.stringify(lines), note, now(), now(),
    );
    db.prepare('INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)')
      .run(id, 'placed', 'Order placed from the AquaNest app', now());

    pushNotification(user.id, `Order ${number} placed`,
      `We received your order for ${lines.length} item${lines.length > 1 ? 's' : ''}. Total ₹${total.toLocaleString('en-IN')}.`,
      'order');
    notifyAdmins('New order received', `${number} · ${user.name} · ₹${total.toLocaleString('en-IN')} (${paymentMethod.toUpperCase()})`);

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    await dispatchOrderMessages({ user, order, lines });

    res.status(201).json({
      order: {
        ...order,
        items: JSON.parse(order.items),
        address: JSON.parse(order.address),
        events: [{ status: 'placed', note: 'Order placed from the AquaNest app', createdAt: now() }],
      },
    });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

app.get('/api/orders', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ orders: rows.map((o) => ({ ...o, items: JSON.parse(o.items), address: JSON.parse(o.address) })) });
});

app.get('/api/orders/:id', authMiddleware, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (order.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'This order belongs to another account.' });
  }
  const events = db.prepare('SELECT status, note, created_at AS createdAt FROM order_events WHERE order_id = ? ORDER BY id').all(order.id);
  res.json({ order: { ...order, items: JSON.parse(order.items), address: JSON.parse(order.address), events } });
});

app.post('/api/orders/:id/cancel', authMiddleware, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (!['placed', 'confirmed'].includes(order.status)) {
    return res.status(400).json({ error: 'This order has already been packed and cannot be cancelled online.' });
  }
  db.prepare("UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ?").run(now(), order.id);
  db.prepare('INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)')
    .run(order.id, 'cancelled', 'Cancelled by customer', now());
  pushNotification(order.user_id, `Order ${order.number} cancelled`, 'Your cancellation is confirmed. Any payment is refunded in 3–5 working days.', 'order');
  res.json({ ok: true });
});

/* ── service desk ───────────────────────────────────────────────────────── */

app.post('/api/service-requests', authMiddleware, (req, res) => {
  const { productId, kind = 'repair', issue, preferredDate, slot, address, orderId } = req.body || {};
  if (!issue) return res.status(400).json({ error: 'Tell us what needs attention.' });
  const id = newId('srv');
  db.prepare(
    `INSERT INTO service_requests (id, user_id, order_id, product_id, kind, issue, preferred_date, slot, address, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,'open',?,?)`,
  ).run(id, req.user.id, orderId || null, productId || null, kind, issue, preferredDate || null,
    slot || null, address ? JSON.stringify(address) : null, now(), now());
  const user = findUserById(req.user.id);
  pushNotification(req.user.id, 'Service request logged', 'Our service desk will confirm a technician within 24 hours.', 'service');
  notifyAdmins('New service request', `${user.name} · ${kind} · ${issue.slice(0, 90)}`, 'service');
  res.status(201).json({ request: db.prepare('SELECT * FROM service_requests WHERE id = ?').get(id) });
});

app.get('/api/service-requests', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM service_requests WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({
    requests: rows.map((r) => ({
      ...r,
      address: r.address ? JSON.parse(r.address) : null,
      productName: r.product_id ? findProduct(r.product_id)?.name : undefined,
    })),
  });
});

/* ── notifications ──────────────────────────────────────────────────────── */

app.get('/api/notifications', authMiddleware, (req, res) => {
  const rows = db.prepare(
    'SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 60',
  ).all(req.user.id);
  res.json({ notifications: rows, unread: rows.filter((n) => !n.read).length });
});

app.post('/api/notifications/:id/read', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ ok: true });
});

app.post('/api/notifications/read-all', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

/* ── payments ───────────────────────────────────────────────────────────── */

app.post('/api/payments/razorpay/order', authMiddleware, async (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.body?.orderId, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  try {
    if (keyId && keySecret) {
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        },
        body: JSON.stringify({ amount: Math.round(order.total * 100), currency: 'INR', receipt: order.number }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.description || 'Razorpay rejected the order.');
      db.prepare('UPDATE orders SET razorpay_order_id = ? WHERE id = ?').run(data.id, order.id);
      return res.json({ keyId, razorpayOrderId: data.id, amount: data.amount, testMode: keyId.startsWith('rzp_test_') });
    }
    const mockId = `order_TEST${Date.now().toString().slice(-10)}`;
    db.prepare('UPDATE orders SET razorpay_order_id = ? WHERE id = ?').run(mockId, order.id);
    res.json({ keyId: 'rzp_test_1DP5mmOlF5G5ag', razorpayOrderId: mockId, amount: Math.round(order.total * 100), testMode: true, simulated: true });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.post('/api/payments/razorpay/verify', authMiddleware, (req, res) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body || {};
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (secret && !process.env.RAZORPAY_SIMULATE) {
    const expected = crypto.createHmac('sha256', secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
    if (expected !== razorpaySignature) {
      return res.status(400).json({ error: 'Payment signature did not match.' });
    }
  }

  db.prepare("UPDATE orders SET payment_status = 'paid', razorpay_payment_id = ?, updated_at = ? WHERE id = ?")
    .run(razorpayPaymentId || `pay_TEST${Date.now()}`, now(), order.id);
  db.prepare('INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)')
    .run(order.id, 'confirmed', 'Payment received via Razorpay test mode', now());
  db.prepare("UPDATE orders SET status = 'confirmed' WHERE id = ? AND status = 'placed'").run(order.id);
  pushNotification(order.user_id, `Payment received for ${order.number}`,
    `₹${order.total.toLocaleString('en-IN')} paid successfully.`, 'payment');
  notifyAdmins('Payment received', `${order.number} · ₹${order.total.toLocaleString('en-IN')} paid via Razorpay.`, 'payment');

  res.json({ ok: true, paymentId: razorpayPaymentId, simulated: !secret });
});

/* ── admin ──────────────────────────────────────────────────────────────── */

app.get('/api/admin/overview', authMiddleware, requireRole('admin'), (req, res) => {
  const revenue = db.prepare("SELECT COALESCE(SUM(total),0) AS v FROM orders WHERE status != 'cancelled'").get().v;
  const counts = {
    orders: db.prepare('SELECT COUNT(*) AS n FROM orders').get().n,
    pendingOrders: db.prepare("SELECT COUNT(*) AS n FROM orders WHERE status IN ('placed','confirmed','packed')").get().n,
    customers: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'").get().n,
    dealers: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'dealer'").get().n,
    pendingDealers: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'dealer' AND dealer_status = 'pending'").get().n,
    openService: db.prepare("SELECT COUNT(*) AS n FROM service_requests WHERE status IN ('open','scheduled','in_progress')").get().n,
  };
  const recent = db.prepare(
    `SELECT o.id, o.number, o.total, o.status, o.payment_method, o.created_at, u.name AS customer
       FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 6`,
  ).all();
  const series = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const day = d.toISOString().slice(0, 10);
    const row = db.prepare(
      "SELECT COALESCE(SUM(total),0) AS revenue, COUNT(*) AS orders FROM orders WHERE date(created_at) = ? AND status != 'cancelled'",
    ).get(day);
    series.push({ day, revenue: row.revenue, orders: row.orders });
  }
  const top = db.prepare(
    `SELECT json_extract(value,'$.name') AS name, SUM(json_extract(value,'$.qty')) AS units
       FROM orders, json_each(orders.items) WHERE orders.status != 'cancelled'
       GROUP BY name ORDER BY units DESC LIMIT 5`,
  ).all();
  const lowStock = products.filter((p) => p.stock < 25).slice(0, 6)
    .map((p) => ({ id: p.id, name: p.name, stock: p.stock }));
  res.json({ revenue: round(revenue), counts, recent, series, top, lowStock });
});

app.get('/api/admin/orders', authMiddleware, requireRole('admin'), (req, res) => {
  const { status } = req.query;
  const rows = db.prepare(
    `SELECT o.*, u.name AS customer, u.email AS email, u.role AS customer_role
       FROM orders o JOIN users u ON u.id = o.user_id
      ${status && status !== 'all' ? 'WHERE o.status = ?' : ''}
      ORDER BY o.created_at DESC`,
  ).all(...(status && status !== 'all' ? [status] : []));
  res.json({ orders: rows.map((o) => ({ ...o, items: JSON.parse(o.items), address: JSON.parse(o.address) })) });
});

app.patch('/api/admin/orders/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const { status, note } = req.body || {};
  const allowed = ['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Unknown order status.' });
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, now(), order.id);
  db.prepare('INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)')
    .run(order.id, status, note || `Marked ${status} by the admin team`, now());
  const copy = {
    shipped: 'Your order is on the way.',
    delivered: 'Delivered. We would love a review.',
    cancelled: 'Your order was cancelled. Any payment is refunded in 3–5 working days.',
    confirmed: 'Your order is confirmed and being prepared.',
    packed: 'Your order is packed and ready for dispatch.',
    placed: 'Order received.',
  }[status];
  pushNotification(order.user_id, `Order ${order.number}: ${status}`, copy, 'order');
  res.json({ ok: true });
});

app.get('/api/admin/dealers', authMiddleware, requireRole('admin'), (req, res) => {
  const rows = db.prepare("SELECT * FROM users WHERE role = 'dealer' ORDER BY created_at DESC").all();
  const spend = db.prepare(
    "SELECT user_id, COUNT(*) AS orders, COALESCE(SUM(total),0) AS value FROM orders WHERE status != 'cancelled' GROUP BY user_id",
  ).all();
  const map = Object.fromEntries(spend.map((s) => [s.user_id, s]));
  res.json({
    dealers: rows.map((d) => ({
      ...publicUser(d), orders: map[d.id]?.orders || 0, lifetimeValue: map[d.id]?.value || 0,
    })),
  });
});

app.patch('/api/admin/dealers/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const { action } = req.body || {};
  if (!['approve', 'reject', 'suspend'].includes(action)) return res.status(400).json({ error: 'Unknown action.' });
  const dealer = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'dealer'").get(req.params.id);
  if (!dealer) return res.status(404).json({ error: 'Dealer not found.' });
  const status = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'suspended';
  db.prepare('UPDATE users SET dealer_status = ? WHERE id = ?').run(status, dealer.id);
  pushNotification(
    dealer.id,
    action === 'approve' ? 'Wholesale access approved' : action === 'reject' ? 'Dealer application declined' : 'Dealer account suspended',
    action === 'approve'
      ? 'Your dealer account is live. Wholesale prices are now visible across the catalogue.'
      : action === 'reject'
        ? 'We could not verify your business details. Reply to this message with your GSTIN to reapply.'
        : 'Wholesale pricing is paused on your account. Contact your account manager.',
    'dealer',
  );
  res.json({ ok: true, dealerStatus: status });
});

app.get('/api/admin/service-requests', authMiddleware, requireRole('admin'), (req, res) => {
  const rows = db.prepare(
    `SELECT s.*, u.name AS customer, u.phone AS phone, u.email AS email
       FROM service_requests s JOIN users u ON u.id = s.user_id ORDER BY s.created_at DESC`,
  ).all();
  res.json({
    requests: rows.map((r) => ({
      ...r,
      address: r.address ? JSON.parse(r.address) : null,
      productName: r.product_id ? findProduct(r.product_id)?.name : null,
    })),
  });
});

app.patch('/api/admin/service-requests/:id', authMiddleware, requireRole('admin'), (req, res) => {
  const { status, technician } = req.body || {};
  const allowed = ['open', 'scheduled', 'in_progress', 'resolved', 'cancelled'];
  if (status && !allowed.includes(status)) return res.status(400).json({ error: 'Unknown service status.' });
  const row = db.prepare('SELECT * FROM service_requests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Request not found.' });
  db.prepare('UPDATE service_requests SET status = COALESCE(?, status), technician = COALESCE(?, technician), updated_at = ? WHERE id = ?')
    .run(status || null, technician || null, now(), row.id);
  pushNotification(row.user_id, 'Service update',
    technician ? `${technician} has been assigned to your request.` : `Your service request is now ${status}.`, 'service');
  res.json({ ok: true });
});

app.get('/api/admin/messages', authMiddleware, requireRole('admin'), (req, res) => {
  res.json({ messages: db.prepare('SELECT * FROM messages ORDER BY created_at DESC LIMIT 80').all() });
});

app.get('/api/admin/customers', authMiddleware, requireRole('admin'), (req, res) => {
  const rows = db.prepare(
    `SELECT u.*, COUNT(o.id) AS orders, COALESCE(SUM(o.total),0) AS spend
       FROM users u LEFT JOIN orders o ON o.user_id = u.id AND o.status != 'cancelled'
      WHERE u.role IN ('customer','dealer') GROUP BY u.id ORDER BY spend DESC`,
  ).all();
  res.json({ customers: rows.map((u) => ({ ...publicUser(u), orders: u.orders, spend: u.spend })) });
});

/* ── misc ───────────────────────────────────────────────────────────────── */

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'aquanest-api', time: now(), products: products.length });
});

app.use((req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Something went wrong.' });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`AquaNest API listening on http://localhost:${port}`);
  console.log(`${products.length} products · ${categories.length} categories · ${adminIds().length} admin account(s)`);
});
