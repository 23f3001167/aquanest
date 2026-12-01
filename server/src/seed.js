import 'dotenv/config';
import { db } from './db.js';
import { hashPassword } from './auth.js';
import { products, findProduct } from './data/catalog.js';
import { makeReferralCode, newId, pushNotification } from './store.js';

const now = (offsetDays = 0, hour = 11) => {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  d.setHours(hour, 20, 0, 0);
  return d.toISOString();
};

const ADDRESSES = {
  home: {
    label: 'Home',
    line1: '402, Lotus Residency, Baner Road',
    line2: 'Near Balewadi Stadium',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411045',
    phone: '+91 98220 41577',
    lat: 18.5679,
    lng: 73.7796,
  },
  shop: {
    label: 'Shop',
    line1: 'Shop 7, Ganga Complex, FC Road',
    line2: 'Shivajinagar',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411005',
    phone: '+91 98220 33110',
    lat: 18.5236,
    lng: 73.8478,
  },
};

function addUser({ name, email, password, role, dealerStatus = 'none', phone = '', business, city, gstin }) {
  const id = newId('usr');
  db.prepare(
    `INSERT INTO users (id, name, email, phone, password_hash, role, dealer_status, business_name, gstin, city, referral_code, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(id, name, email, phone, hashPassword(password), role, dealerStatus, business || null, gstin || null,
    city || null, makeReferralCode(name), now(60));
  return id;
}

function seedOrder(userId, items, { status, daysAgo, paymentMethod = 'cod', paymentStatus = 'due', address = ADDRESSES.home, note = '' }) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const lines = items.map(([productId, qty]) => {
    const p = findProduct(productId);
    const unitPrice = user.role === 'dealer' ? p.dealerPrice : p.price;
    return {
      productId, name: p.name, subtitle: p.subtitle, photo: p.photo, qty,
      unitPrice, lineTotal: unitPrice * qty,
    };
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const shipping = subtotal >= (user.role === 'dealer' ? 25000 : 4999) ? 0 : user.role === 'dealer' ? 299 : 149;
  const total = subtotal + shipping;
  const id = newId('ord');
  const count = db.prepare('SELECT COUNT(*) AS n FROM orders').get().n;
  const number = `AN-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
  const created = now(daysAgo);
  db.prepare(
    `INSERT INTO orders (id, number, user_id, status, subtotal, discount, shipping, total, payment_method,
      payment_status, address, items, note, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(id, number, userId, status, subtotal, 0, shipping, total, paymentMethod,
    paymentStatus, JSON.stringify(address), JSON.stringify(lines), note, created, created);

  const flow = {
    placed: ['placed'],
    confirmed: ['placed', 'confirmed'],
    packed: ['placed', 'confirmed', 'packed'],
    shipped: ['placed', 'confirmed', 'packed', 'shipped'],
    delivered: ['placed', 'confirmed', 'packed', 'shipped', 'delivered'],
  }[status] || ['placed'];
  flow.forEach((step, i) => {
    db.prepare('INSERT INTO order_events (order_id, status, note, created_at) VALUES (?,?,?,?)')
      .run(id, step, i === 0 ? 'Order placed from the AquaNest app' : `Marked ${step}`, now(daysAgo - i * 0.2, 11 + i));
  });
  return { id, number, total };
}

export function ensureSeed() {
  const existing = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (existing > 0) return;

  const admin = addUser({
    name: 'Ananya Rao', email: 'admin@aquanest.in', password: 'Admin@123', role: 'admin',
    phone: '+91 98220 10001', city: 'Pune',
  });
  const customer = addUser({
    name: 'Rohit Sharma', email: 'demo@aquanest.in', password: 'Demo@1234', role: 'customer',
    phone: '+91 98220 41577', city: 'Pune',
  });
  const dealer = addUser({
    name: 'Meera Kulkarni', email: 'dealer@aquanest.in', password: 'Dealer@1234', role: 'dealer',
    dealerStatus: 'approved', phone: '+91 98220 77654', business: 'Kulkarni Aqua Traders',
    city: 'Pune', gstin: '27AAKPK4421L1ZP',
  });
  const pending = addUser({
    name: 'Imran Sheikh', email: 'imran@aquahub.in', password: 'Dealer@1234', role: 'dealer',
    dealerStatus: 'pending', phone: '+91 90040 22118', business: 'AquaHub Enterprises',
    city: 'Nashik', gstin: '27AABCS9920M1Z3',
  });
  addUser({
    name: 'Priya Nair', email: 'priya@example.com', password: 'Priya@1234', role: 'customer',
    phone: '+91 99870 11223', city: 'Bengaluru',
  });

  seedOrder(customer, [['pure-7', 1], ['filter-sediment', 2]], {
    status: 'delivered', daysAgo: 26, paymentMethod: 'razorpay', paymentStatus: 'paid', address: ADDRESSES.home,
  });
  seedOrder(customer, [['spare-service-kit', 1]], {
    status: 'shipped', daysAgo: 4, paymentMethod: 'razorpay', paymentStatus: 'paid', address: ADDRESSES.home,
  });
  seedOrder(customer, [['dispenser-tabletop', 1], ['spare-faucet-copper', 1]], {
    status: 'placed', daysAgo: 0, paymentMethod: 'cod', paymentStatus: 'due', address: ADDRESSES.shop,
    note: 'Please call before delivery, gate is locked after 8 pm.',
  });
  seedOrder(dealer, [['pure-7', 6], ['filter-membrane-80', 10], ['filter-sediment', 20]], {
    status: 'packed', daysAgo: 2, paymentMethod: 'razorpay', paymentStatus: 'paid', address: ADDRESSES.shop,
    note: 'Bulk stock for the Kothrud counter.',
  });
  seedOrder(dealer, [['dispenser-floor', 4], ['filter-carbon-block', 12]], {
    status: 'delivered', daysAgo: 18, paymentMethod: 'razorpay', paymentStatus: 'paid', address: ADDRESSES.shop,
  });

  const req1 = newId('srv');
  db.prepare(
    `INSERT INTO service_requests (id, user_id, product_id, kind, issue, preferred_date, slot, address, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(req1, customer, 'pure-7', 'repair', 'TDS light is red and the flow has slowed down over the last week.',
    now(-2).slice(0, 10), '10:00 – 12:00', JSON.stringify(ADDRESSES.home), 'scheduled', now(3), now(2));

  const req2 = newId('srv');
  db.prepare(
    `INSERT INTO service_requests (id, user_id, product_id, kind, issue, preferred_date, slot, address, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(req2, dealer, 'commercial-25', 'installation', 'Two new commercial units to be installed at our Kothrud outlet.',
    now(-4).slice(0, 10), '14:00 – 16:00', JSON.stringify(ADDRESSES.shop), 'open', now(1), now(1));

  pushNotification(customer, 'Order AN-2026-0002 shipped',
    'Your annual service kit is with Delhivery. Expected tomorrow by 6 pm.', 'order');
  pushNotification(customer, 'Service visit confirmed',
    'Technician Suresh will visit on the selected morning slot. You can reschedule from the app.', 'service');
  pushNotification(dealer, 'Wholesale access approved',
    'Your dealer account is live. Wholesale prices are now visible across the catalogue.', 'dealer');
  pushNotification(admin, 'Dealer application received',
    'AquaHub Enterprises (Nashik) applied for wholesale access.', 'dealer');

  console.log('Seeded demo accounts and orders.');
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  ensureSeed();
  const counts = {
    users: db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
    orders: db.prepare('SELECT COUNT(*) AS n FROM orders').get().n,
    products: products.length,
  };
  console.log(counts);
}
