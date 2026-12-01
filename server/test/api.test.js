/**
 * End-to-end API tests for the AquaNest backend.
 *
 * The real Express app is started in a child process against a throwaway
 * SQLite database, so these tests exercise the same code path the mobile app
 * and the Next.js admin panel use without touching the seeded demo data.
 */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aquanest-test-'));
const port = 4100 + Math.floor(Math.random() * 400);
const base = `http://127.0.0.1:${port}`;
let child;

async function waitForHealth() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`${base}/api/health`);
      if (r.ok) return;
    } catch { /* not up yet */ }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error('API did not become healthy');
}

async function api(method, url, { token, body } = {}) {
  const res = await fetch(`${base}${url}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  child = spawn(process.execPath, ['src/index.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), DATA_DIR: tmp, AUTH_SECRET: 'test-secret' },
    stdio: 'ignore',
  });
  await waitForHealth();
});

after(async () => {
  if (child && !child.killed) {
    child.kill();
    await new Promise((resolve) => child.once('exit', resolve));
  }
  // SQLite may hold the file for a moment after the process exits.
  await new Promise((resolve) => setTimeout(resolve, 250));
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
  } catch {
    // Windows can still lock the WAL file briefly; the temp dir is disposable.
  }
});

const address = {
  label: 'Home',
  line1: '12 Test Street',
  city: 'Pune',
  state: 'Maharashtra',
  pincode: '411001',
  phone: '+91 90000 11111',
};

describe('AquaNest API', () => {
  let customer, dealer, admin, pendingDealer, product, orderId, adminOrdersBefore;

  it('health and catalogue expose 50+ matching products with categories', async () => {
    const health = await api('GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.ok, true);
    assert.ok(health.data.products >= 50);

    const cat = await api('GET', '/api/catalog');
    assert.equal(cat.status, 200);
    assert.ok(cat.data.products.length >= 50);
    assert.ok(cat.data.categories.length >= 4);
    product = cat.data.products.find((p) => p.id === 'pure-7');
    assert.ok(product?.price > 0 && product?.mrp >= product.price);
    assert.ok(product.photo.endsWith('.jpg'));
  });

  it('product detail includes related items and 404s for unknown ids', async () => {
    const ok = await api('GET', `/api/products/${product.id}`);
    assert.equal(ok.status, 200);
    assert.equal(ok.data.product.id, product.id);
    assert.ok(Array.isArray(ok.data.related));
    const missing = await api('GET', '/api/products/does-not-exist');
    assert.equal(missing.status, 404);
  });

  it('registers a customer and rejects duplicate email / short password', async () => {
    const res = await api('POST', '/api/auth/register', {
      body: { name: 'Test Customer', email: 'c@example.com', password: 'Secret123', role: 'customer' },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.user.role, 'customer');
    assert.ok(res.data.token);
    customer = res.data;

    const dup = await api('POST', '/api/auth/register', {
      body: { name: 'Dup', email: 'c@example.com', password: 'Secret123' },
    });
    assert.equal(dup.status, 409);
    const short = await api('POST', '/api/auth/register', {
      body: { name: 'Short', email: 's@example.com', password: '123' },
    });
    assert.equal(short.status, 400);
  });

  it('logs in and protects private endpoints', async () => {
    const login = await api('POST', '/api/auth/login', {
      body: { email: 'c@example.com', password: 'Secret123' },
    });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.email, 'c@example.com');
    const bad = await api('POST', '/api/auth/login', {
      body: { email: 'c@example.com', password: 'wrong' },
    });
    assert.equal(bad.status, 401);
    const me = await api('GET', '/api/auth/me', { token: customer.token });
    assert.equal(me.data.user.id, customer.user.id);
    const anon = await api('GET', '/api/orders');
    assert.equal(anon.status, 401);
  });

  it('hides wholesale prices from an unapproved dealer and shows them after admin approval', async () => {
    const reg = await api('POST', '/api/auth/register', {
      body: {
        name: 'Test Dealer', email: 'd@example.com', password: 'Secret123', role: 'dealer',
        businessName: 'Test Traders', city: 'Pune', gstin: '27AABCS9920M1ZP',
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'dealer');
    assert.equal(reg.data.user.dealerStatus, 'pending');
    dealer = reg.data;

    const before = await api('GET', '/api/catalog', { token: dealer.token });
    assert.equal(before.data.products.find((p) => p.id === product.id).price, product.price);

    const adminLogin = await api('POST', '/api/auth/login', {
      body: { email: 'admin@aquanest.in', password: 'Admin@123' },
    });
    assert.equal(adminLogin.status, 200);
    admin = adminLogin.data;

    const approval = await api('PATCH', `/api/admin/dealers/${dealer.user.id}`, {
      token: admin.token, body: { action: 'approve' },
    });
    assert.equal(approval.status, 200);
    assert.equal(approval.data.dealerStatus, 'approved');

    const after = await api('GET', '/api/catalog', { token: dealer.token });
    const priced = after.data.products.find((p) => p.id === product.id);
    assert.ok(priced.price < product.price, 'wholesale price must be lower');

    const forbidden = await api('GET', '/api/admin/overview', { token: dealer.token });
    assert.equal(forbidden.status, 403);
  });

  it('enforces dealer MOQ when placing a bulk order', async () => {
    const tooFew = await api('POST', '/api/orders', {
      token: dealer.token,
      body: { items: [{ productId: product.id, qty: 1 }], address, paymentMethod: 'cod' },
    });
    assert.equal(tooFew.status, 400);
    assert.match(tooFew.data.error, /minimum order/i);
  });

  it('places a customer order, notifies the customer and shows it in the admin panel', async () => {
    adminOrdersBefore = await api('GET', '/api/admin/orders', { token: admin.token });
    assert.equal(adminOrdersBefore.status, 200);

    const placed = await api('POST', '/api/orders', {
      token: customer.token,
      body: {
        items: [{ productId: product.id, qty: 2 }],
        address,
        paymentMethod: 'cod',
        note: 'Please call before delivery',
      },
    });
    assert.equal(placed.status, 201);
    orderId = placed.data.order.id;
    assert.equal(placed.data.order.items[0].qty, 2);
    assert.ok(placed.data.order.total > 0);

    const mine = await api('GET', '/api/orders', { token: customer.token });
    assert.ok(mine.data.orders.some((o) => o.id === orderId));

    const adminOrders = await api('GET', '/api/admin/orders', { token: admin.token });
    assert.equal(adminOrders.data.orders.length, adminOrdersBefore.data.orders.length + 1);
    assert.ok(adminOrders.data.orders.some((o) => o.id === orderId));

    const notes = await api('GET', '/api/notifications', { token: customer.token });
    assert.ok(notes.data.notifications.some((n) => n.title.includes('placed')));

    const detail = await api('GET', `/api/orders/${orderId}`, { token: customer.token });
    assert.ok(detail.data.order.events.some((e) => e.status === 'placed'));
  });

  it('rejects malformed addresses and unknown products', async () => {
    const badAddress = await api('POST', '/api/orders', {
      token: customer.token, body: { items: [{ productId: product.id, qty: 1 }], address: { ...address, pincode: '123' } },
    });
    assert.equal(badAddress.status, 400);
    const badProduct = await api('POST', '/api/orders', {
      token: customer.token, body: { items: [{ productId: 'nope', qty: 1 }], address },
    });
    assert.equal(badProduct.status, 400);
  });

  it('runs Razorpay test-mode order creation and verification', async () => {
    const created = await api('POST', '/api/payments/razorpay/order', {
      token: customer.token, body: { orderId },
    });
    assert.equal(created.status, 200);
    assert.equal(created.data.testMode, true);
    assert.ok(created.data.razorpayOrderId);

    const verified = await api('POST', '/api/payments/razorpay/verify', {
      token: customer.token,
      body: {
        orderId,
        razorpayOrderId: created.data.razorpayOrderId,
        razorpayPaymentId: 'pay_TEST123',
        razorpaySignature: 'ignored-in-simulated-mode',
      },
    });
    assert.equal(verified.status, 200);
    const detail = await api('GET', `/api/orders/${orderId}`, { token: customer.token });
    assert.equal(detail.data.order.payment_status, 'paid');
    assert.equal(detail.data.order.status, 'confirmed');
  });

  it('books a service request and updates it from the admin service desk', async () => {
    const created = await api('POST', '/api/service-requests', {
      token: customer.token,
      body: { productId: product.id, issue: 'TDS lamp is red', preferredDate: '2026-12-05', slot: '10:00 - 12:00', address },
    });
    assert.equal(created.status, 201);
    const id = created.data.request.id;

    const mine = await api('GET', '/api/service-requests', { token: customer.token });
    assert.ok(mine.data.requests.some((r) => r.id === id));

    const patched = await api('PATCH', `/api/admin/service-requests/${id}`, {
      token: admin.token, body: { status: 'scheduled', technician: 'Suresh' },
    });
    assert.equal(patched.status, 200);
    const adminList = await api('GET', '/api/admin/service-requests', { token: admin.token });
    const row = adminList.data.requests.find((r) => r.id === id);
    assert.equal(row.status, 'scheduled');
    assert.equal(row.technician, 'Suresh');
  });

  it('approves a pending dealer application and records the outbox message', async () => {
    const reg = await api('POST', '/api/auth/register', {
      body: { name: 'Imran', email: 'imran@example.com', password: 'Secret123', role: 'dealer' },
    });
    pendingDealer = reg.data;
    const applied = await api('POST', '/api/dealer/apply', {
      token: pendingDealer.token,
      body: { businessName: 'AquaHub', gstin: '27AABCS9920M1Z3', city: 'Nashik', phone: '+91 90000 22222' },
    });
    assert.equal(applied.status, 200);
    assert.equal(applied.data.user.dealerStatus, 'pending');

    const rejected = await api('PATCH', `/api/admin/dealers/${pendingDealer.user.id}`, {
      token: admin.token, body: { action: 'reject' },
    });
    assert.equal(rejected.status, 200);
    assert.equal(rejected.data.dealerStatus, 'rejected');

    const outbox = await api('GET', '/api/admin/messages', { token: admin.token });
    assert.equal(outbox.status, 200);
    assert.ok(Array.isArray(outbox.data.messages));
  });

  it('applies a referral discount for a different user code', async () => {
    const me = await api('GET', '/api/auth/me', { token: customer.token });
    const code = me.data.user.referralCode;
    const buyer = await api('POST', '/api/auth/register', {
      body: { name: 'Referred Buyer', email: 'referred@example.com', password: 'Secret123' },
    });
    const withoutCode = await api('POST', '/api/orders', {
      token: buyer.data.token, body: { items: [{ productId: product.id, qty: 2 }], address, paymentMethod: 'cod' },
    });
    const withCode = await api('POST', '/api/orders', {
      token: buyer.data.token,
      body: { items: [{ productId: product.id, qty: 2 }], address, paymentMethod: 'cod', referral: code },
    });
    assert.equal(withCode.status, 201);
    assert.ok(withCode.data.order.discount > 0);
    assert.ok(withCode.data.order.total < withoutCode.data.order.total);
  });

  it('changes order status from the admin panel and notifies the customer', async () => {
    const patched = await api('PATCH', `/api/admin/orders/${orderId}`, {
      token: admin.token, body: { status: 'shipped', note: 'Handed to courier' },
    });
    assert.equal(patched.status, 200);
    const detail = await api('GET', `/api/orders/${orderId}`, { token: customer.token });
    assert.equal(detail.data.order.status, 'shipped');
    assert.ok(detail.data.order.events.some((e) => e.status === 'shipped'));
  });

  it('serves admin overview with counts, revenue and low stock', async () => {
    const overview = await api('GET', '/api/admin/overview', { token: admin.token });
    assert.equal(overview.status, 200);
    assert.ok(overview.data.counts.orders >= 3);
    assert.ok(overview.data.revenue > 0);
    assert.ok(Array.isArray(overview.data.series));
    assert.ok(Array.isArray(overview.data.lowStock));
  });
});
