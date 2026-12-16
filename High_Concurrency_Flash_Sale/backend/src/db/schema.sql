CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, phone TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('CUSTOMER','ORGANIZER_ADMIN','GATEKEEPER'))
);
CREATE TABLE IF NOT EXISTS user_credentials (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires_at);
CREATE TABLE IF NOT EXISTS auth_attempts (
 client_key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, resets_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_attempts_expiry ON auth_attempts(resets_at);
CREATE TABLE IF NOT EXISTS manager_bootstrap (
 id INTEGER PRIMARY KEY CHECK (id = 1),
 completed_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, title TEXT NOT NULL, starts_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS official_event_details (
 event_id TEXT PRIMARY KEY REFERENCES events(id),
 schedule TEXT NOT NULL, description TEXT NOT NULL, source_url TEXT NOT NULL,
 registration_url TEXT, admission TEXT
);
CREATE TABLE IF NOT EXISTS organizations (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS profiles (user_id TEXT PRIMARY KEY REFERENCES users(id));
CREATE TABLE IF NOT EXISTS roles (code TEXT PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO roles(code, name) VALUES ('GATEKEEPER', 'Nhân viên soát vé'), ('ORGANIZER_ADMIN', 'Quản trị sự kiện')
 ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS organization_members (
 organization_id TEXT NOT NULL REFERENCES organizations(id),
 user_id TEXT NOT NULL REFERENCES profiles(user_id),
 role_code TEXT NOT NULL REFERENCES roles(code),
 PRIMARY KEY(organization_id, user_id, role_code)
);
CREATE TABLE IF NOT EXISTS event_details (
 event_id TEXT PRIMARY KEY REFERENCES events(id), artist TEXT NOT NULL, city TEXT NOT NULL, venue TEXT NOT NULL,
 max_quota INTEGER NOT NULL CHECK(max_quota > 0)
);
CREATE TABLE IF NOT EXISTS inventory (
 id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(id), label TEXT NOT NULL,
 price INTEGER NOT NULL CHECK(price >= 0), available INTEGER NOT NULL CHECK(available >= 0)
);
CREATE TABLE IF NOT EXISTS vouchers (
 code TEXT PRIMARY KEY, headline TEXT NOT NULL, discount INTEGER NOT NULL, minimum INTEGER NOT NULL,
 max_uses INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, expires_at INTEGER, published INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), inventory_id TEXT NOT NULL REFERENCES inventory(id),
 quantity INTEGER NOT NULL, unit_price INTEGER NOT NULL, total INTEGER NOT NULL, expires_at INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT', voucher_code TEXT REFERENCES vouchers(code),
 discount INTEGER NOT NULL DEFAULT 0, paid_at INTEGER, UNIQUE(user_id, id)
);
CREATE INDEX IF NOT EXISTS orders_expiry ON orders(status, expires_at);
CREATE TABLE IF NOT EXISTS tickets (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), checked_in_at INTEGER, gate TEXT
);

