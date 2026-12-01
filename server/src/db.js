import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const dataDir = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(here, '..', 'data');

fs.mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, 'aquanest.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id             TEXT PRIMARY KEY,
    name           TEXT NOT NULL,
    email          TEXT NOT NULL UNIQUE,
    phone          TEXT NOT NULL DEFAULT '',
    password_hash  TEXT NOT NULL,
    role           TEXT NOT NULL DEFAULT 'customer',
    dealer_status  TEXT NOT NULL DEFAULT 'none',
    business_name  TEXT,
    gstin          TEXT,
    city           TEXT,
    referral_code  TEXT UNIQUE,
    referred_by    TEXT,
    created_at     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id                 TEXT PRIMARY KEY,
    number             TEXT NOT NULL UNIQUE,
    user_id            TEXT NOT NULL REFERENCES users(id),
    status             TEXT NOT NULL DEFAULT 'placed',
    subtotal           REAL NOT NULL,
    discount           REAL NOT NULL DEFAULT 0,
    shipping           REAL NOT NULL DEFAULT 0,
    total              REAL NOT NULL,
    payment_method     TEXT NOT NULL,
    payment_status     TEXT NOT NULL DEFAULT 'pending',
    razorpay_order_id  TEXT,
    razorpay_payment_id TEXT,
    address            TEXT NOT NULL,
    items              TEXT NOT NULL,
    note               TEXT,
    created_at         TEXT NOT NULL,
    updated_at         TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_events (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id   TEXT NOT NULL REFERENCES orders(id),
    status     TEXT NOT NULL,
    note       TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS service_requests (
    id             TEXT PRIMARY KEY,
    user_id        TEXT NOT NULL REFERENCES users(id),
    order_id       TEXT,
    product_id     TEXT,
    kind           TEXT NOT NULL,
    issue          TEXT NOT NULL,
    preferred_date TEXT,
    slot           TEXT,
    address        TEXT,
    status         TEXT NOT NULL DEFAULT 'open',
    technician     TEXT,
    created_at     TEXT NOT NULL,
    updated_at     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id         TEXT PRIMARY KEY,
    user_id    TEXT,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    kind       TEXT NOT NULL DEFAULT 'order',
    read       INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id         TEXT PRIMARY KEY,
    channel    TEXT NOT NULL,
    to_address TEXT NOT NULL,
    subject    TEXT,
    body       TEXT NOT NULL,
    provider   TEXT NOT NULL,
    status     TEXT NOT NULL,
    error      TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id         TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    user_id    TEXT NOT NULL,
    rating     INTEGER NOT NULL,
    comment    TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
  CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id);
  CREATE INDEX IF NOT EXISTS idx_service_user ON service_requests(user_id);
`);
