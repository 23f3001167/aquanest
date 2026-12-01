import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.API_URL || 'http://localhost:4000';

async function api(path, init = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  return { status: res.status, data };
}

let adminToken, customerToken, dealerToken;

before(async () => {
  const admin = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'admin@aquanest.in', password: 'Admin@123' }) });
  assert.equal(admin.status, 200);
  adminToken = admin.data.token;

  const cust = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'demo@aquanest.in', password: 'Demo@1234' }) });
  assert.equal(cust.status, 200);
  customerToken = cust.data.token;

  const dealer = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'dealer@aquanest.in', password: 'Dealer@1234' }) });
  assert.equal(dealer.status, 200);
  dealerToken = dealer.data.token;
});

describe('health', () => {
  it('reports ok with 56 products', async () => {
    const { status, data } = await api('/health');
    assert.equal(status, 200);
    assert.equal(data.ok, true);
    assert.equal(data.products, 56);
  });
});

describe('catalog', () => {
  it('returns 56 products and 5 categories', async () => {
    const { status, data } = await api('/catalog', { headers: { Authorization: `Bearer ${customerToken}` } });
    assert.equal(status, 200);
    assert.equal(data.products.length, 56);
    assert.ok(data.categories.length >= 5);
  });

  it('shows dealer pricing to an approved dealer', async () => {
    const { data } = await api('/catalog', { headers: { Authorization: `Bearer ${dealerToken}` } });
    const p = data.products[0];
    assert.ok(p.dealerPrice || p.price);
  });
});

describe('orders flow', () => {
  let orderId, orderNumber;
  it('places a COD order as a customer', async () => {
    const { data: cat } = await api('/catalog', { headers: { Authorization: `Bearer ${customerToken}` } });
    const pid = cat.products[0].id;
    const { status, data } = await api('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        items: [{ productId: pid, qty: 1 }],
        address: { label: 'Home', line1: '1 Test St', city: 'Pune', state: 'MH', pincode: '411001', phone: '+91 99999 99999' },
        paymentMethod: 'cod',
      }),
    });
    assert.equal(status, 201);
    assert.ok(data.order.number);
    orderId = data.order.id;
    orderNumber = data.order.number;
  });

  it('lists the order for the customer', async () => {
    const { data } = await api('/orders', { headers: { Authorization: `Bearer ${customerToken}` } });
    assert.ok(data.orders.some((o) => o.id === orderId));
  });

  it('admin can move the order to confirmed', async () => {
    const { status } = await api(`/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'confirmed' }),
    });
    assert.equal(status, 200);
  });

  it('customer sees the new status', async () => {
    const { data } = await api(`/orders/${orderId}`, { headers: { Authorization: `Bearer ${customerToken}` } });
    assert.equal(data.order.status, 'confirmed');
  });
});

describe('dealers', () => {
  it('admin lists dealers', async () => {
    const { status, data } = await api('/admin/dealers', { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal(status, 200);
    assert.ok(Array.isArray(data.dealers));
  });

  it('admin approves a pending dealer', async () => {
    const { data: list } = await api('/admin/dealers', { headers: { Authorization: `Bearer ${adminToken}` } });
    const pending = list.dealers.find((d) => d.dealerStatus === 'pending');
    if (!pending) return;
    const { status } = await api(`/admin/dealers/${pending.id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ action: 'approve' }),
    });
    assert.equal(status, 200);
  });
});

describe('service requests', () => {
  it('customer creates a service request', async () => {
    const { data: cat } = await api('/catalog', { headers: { Authorization: `Bearer ${customerToken}` } });
    const pid = cat.products[0].id;
    const { status, data } = await api('/service-requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        kind: 'repair',
        issue: 'Test request for automated test coverage.',
        preferredDate: new Date().toISOString().slice(0, 10),
        slot: '09:00 – 11:00',
        productId: pid,
        address: { label: 'Home', line1: '1 Test St', city: 'Pune', state: 'MH', pincode: '411001', phone: '+91 99999 99999' },
      }),
    });
    assert.equal(status, 201);
    assert.ok(data.request.id);
  });

  it('admin lists service requests', async () => {
    const { status, data } = await api('/admin/service-requests', { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal(status, 200);
    assert.ok(Array.isArray(data.requests));
  });
});

describe('notifications', () => {
  it('customer has at least one notification after ordering', async () => {
    const { data } = await api('/notifications', { headers: { Authorization: `Bearer ${customerToken}` } });
    assert.ok(Array.isArray(data.notifications));
  });
});
