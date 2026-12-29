CREATE TABLE IF NOT EXISTS profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id),
 auth_user_id UUID UNIQUE,
 verified_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS organizations (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 slug TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS roles (
 code TEXT PRIMARY KEY,
 name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organization_members (
 organization_id UUID NOT NULL REFERENCES organizations(id),
 user_id TEXT NOT NULL REFERENCES profiles(user_id),
 role_code TEXT NOT NULL REFERENCES roles(code),
 PRIMARY KEY (organization_id, user_id, role_code)
);

CREATE TABLE IF NOT EXISTS venues (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 name TEXT NOT NULL,
 city TEXT NOT NULL,
 address TEXT
);

ALTER TABLE events ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
ALTER TABLE events ADD COLUMN IF NOT EXISTS venue_id UUID REFERENCES venues(id);

CREATE TABLE IF NOT EXISTS ticket_zones (
 id TEXT PRIMARY KEY REFERENCES inventory(id),
 description TEXT
);

CREATE TABLE IF NOT EXISTS seats (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 zone_id TEXT NOT NULL REFERENCES ticket_zones(id),
 row_label TEXT NOT NULL,
 seat_number TEXT NOT NULL,
 UNIQUE(zone_id, row_label, seat_number)
);

CREATE TABLE IF NOT EXISTS products (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL REFERENCES organizations(id),
 sku TEXT NOT NULL,
 name TEXT NOT NULL,
 brand TEXT,
 category TEXT,
 original_price BIGINT NOT NULL CHECK (original_price >= 0),
 UNIQUE (organization_id, sku)
);

CREATE TABLE IF NOT EXISTS flash_sale_campaigns (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id UUID NOT NULL REFERENCES organizations(id),
 title TEXT NOT NULL,
 starts_at TIMESTAMPTZ NOT NULL,
 ends_at TIMESTAMPTZ NOT NULL,
 CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS flash_sale_items (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 campaign_id UUID NOT NULL REFERENCES flash_sale_campaigns(id),
 product_id UUID NOT NULL REFERENCES products(id),
 price BIGINT NOT NULL CHECK (price >= 0),
 available INTEGER NOT NULL CHECK (available >= 0),
 max_quota INTEGER NOT NULL CHECK (max_quota > 0),
 UNIQUE(campaign_id, product_id)
);

CREATE TABLE IF NOT EXISTS voucher_claims (
 user_id TEXT NOT NULL REFERENCES profiles(user_id),
 voucher_code TEXT NOT NULL REFERENCES vouchers(code),
 claimed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id, voucher_code)
);

CREATE TABLE IF NOT EXISTS voucher_redemptions (
 order_id TEXT PRIMARY KEY REFERENCES orders(id),
 voucher_code TEXT NOT NULL REFERENCES vouchers(code),
 discount BIGINT NOT NULL CHECK (discount >= 0),
 redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 order_id TEXT NOT NULL REFERENCES orders(id),
 inventory_id TEXT REFERENCES inventory(id),
 flash_sale_item_id UUID REFERENCES flash_sale_items(id),
 quantity INTEGER NOT NULL CHECK (quantity > 0),
 unit_price BIGINT NOT NULL CHECK (unit_price >= 0),
 CHECK (num_nonnulls(inventory_id, flash_sale_item_id) = 1),
 UNIQUE(order_id, inventory_id),
 UNIQUE(order_id, flash_sale_item_id)
);

CREATE TABLE IF NOT EXISTS payments (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 order_id TEXT NOT NULL REFERENCES orders(id),
 provider TEXT NOT NULL,
 provider_reference TEXT NOT NULL,
 status TEXT NOT NULL CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED')),
 amount BIGINT NOT NULL CHECK (amount >= 0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(provider, provider_reference)
);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 payment_id UUID REFERENCES payments(id),
 provider TEXT NOT NULL,
 provider_event_id TEXT NOT NULL,
 payload JSONB NOT NULL,
 received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 processed_at TIMESTAMPTZ,
 UNIQUE(provider, provider_event_id)
);

CREATE TABLE IF NOT EXISTS payment_reconciliations (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 payment_id UUID REFERENCES payments(id),
 webhook_event_id UUID REFERENCES payment_webhook_events(id),
 status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RESOLVED', 'REJECTED')),
 notes TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK (num_nonnulls(payment_id, webhook_event_id) >= 1)
);

CREATE TABLE IF NOT EXISTS ticket_transfers (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 ticket_id TEXT NOT NULL REFERENCES tickets(id),
 sender_id TEXT NOT NULL REFERENCES profiles(user_id),
 recipient_id TEXT NOT NULL REFERENCES profiles(user_id),
 status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'CANCELLED')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK (sender_id <> recipient_id)
);

CREATE TABLE IF NOT EXISTS gate_scan_logs (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 ticket_id TEXT REFERENCES tickets(id),
 staff_id TEXT REFERENCES profiles(user_id),
 gate TEXT NOT NULL,
 result TEXT NOT NULL CHECK (result IN ('ACCEPTED', 'DUPLICATE', 'INVALID')),
 scanned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ip_blocklist (
 address INET PRIMARY KEY,
 reason TEXT NOT NULL,
 blocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 expires_at TIMESTAMPTZ,
 CHECK (expires_at IS NULL OR expires_at > blocked_at)
);

CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);
CREATE INDEX IF NOT EXISTS payments_order_idx ON payments(order_id);
CREATE INDEX IF NOT EXISTS gate_scan_logs_time_idx ON gate_scan_logs(scanned_at DESC);

INSERT INTO roles(code, name) VALUES
 ('CUSTOMER', 'Khách hàng'), ('ORGANIZER_ADMIN', 'Quản trị sự kiện'), ('GATEKEEPER', 'Nhân viên soát vé')
 ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION flashstage.register_profile() RETURNS trigger
 LANGUAGE plpgsql SET search_path TO flashstage AS $$
BEGIN
 INSERT INTO profiles(user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
 RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION flashstage.register_ticket_zone() RETURNS trigger
 LANGUAGE plpgsql SET search_path TO flashstage AS $$
BEGIN
 INSERT INTO ticket_zones(id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
 RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION flashstage.record_demo_order() RETURNS trigger
 LANGUAGE plpgsql SET search_path TO flashstage AS $$
BEGIN
 INSERT INTO order_items(order_id, inventory_id, quantity, unit_price)
 VALUES (NEW.id, NEW.inventory_id, NEW.quantity, NEW.unit_price)
 ON CONFLICT (order_id, inventory_id) DO UPDATE
 SET quantity = EXCLUDED.quantity, unit_price = EXCLUDED.unit_price;
 IF NEW.status = 'PAID' THEN
   INSERT INTO payments(order_id, provider, provider_reference, status, amount, created_at)
   VALUES (NEW.id, 'DEMO', NEW.id, 'SUCCEEDED', NEW.total - NEW.discount, to_timestamp(NEW.paid_at / 1000.0))
   ON CONFLICT (provider, provider_reference) DO NOTHING;
   IF NEW.voucher_code IS NOT NULL THEN
     INSERT INTO voucher_redemptions(order_id, voucher_code, discount, redeemed_at)
     VALUES (NEW.id, NEW.voucher_code, NEW.discount, to_timestamp(NEW.paid_at / 1000.0))
     ON CONFLICT (order_id) DO NOTHING;
   END IF;
 END IF;
 RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER flashstage_register_profile
 AFTER INSERT ON users FOR EACH ROW EXECUTE FUNCTION flashstage.register_profile();
CREATE OR REPLACE TRIGGER flashstage_register_ticket_zone
 AFTER INSERT ON inventory FOR EACH ROW EXECUTE FUNCTION flashstage.register_ticket_zone();
CREATE OR REPLACE TRIGGER flashstage_record_demo_order
 AFTER INSERT OR UPDATE OF inventory_id, quantity, unit_price, status ON orders
 FOR EACH ROW EXECUTE FUNCTION flashstage.record_demo_order();

INSERT INTO profiles(user_id) SELECT id FROM users ON CONFLICT DO NOTHING;
INSERT INTO ticket_zones(id) SELECT id FROM inventory ON CONFLICT DO NOTHING;
INSERT INTO order_items(order_id, inventory_id, quantity, unit_price)
 SELECT id, inventory_id, quantity, unit_price FROM orders ON CONFLICT DO NOTHING;
INSERT INTO payments(order_id, provider, provider_reference, status, amount, created_at)
 SELECT id, 'DEMO', id, 'SUCCEEDED', total - discount, to_timestamp(paid_at / 1000.0)
 FROM orders WHERE status = 'PAID' AND paid_at IS NOT NULL ON CONFLICT DO NOTHING;
INSERT INTO voucher_redemptions(order_id, voucher_code, discount, redeemed_at)
 SELECT id, voucher_code, discount, to_timestamp(paid_at / 1000.0)
 FROM orders WHERE status = 'PAID' AND voucher_code IS NOT NULL AND paid_at IS NOT NULL ON CONFLICT DO NOTHING;
