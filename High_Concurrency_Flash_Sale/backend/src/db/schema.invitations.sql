CREATE TABLE IF NOT EXISTS account_invitations (
 id TEXT PRIMARY KEY,
 organization_id TEXT NOT NULL REFERENCES organizations(id),
 invited_by TEXT NOT NULL REFERENCES users(id),
 email TEXT NOT NULL,
 role_code TEXT NOT NULL CHECK(role_code IN ('CUSTOMER','GATEKEEPER')),
 token_hash TEXT NOT NULL UNIQUE,
 created_at BIGINT NOT NULL,
 expires_at BIGINT NOT NULL,
 accepted_at BIGINT,
 accepted_by TEXT REFERENCES users(id),
 revoked_at BIGINT
);
CREATE INDEX IF NOT EXISTS account_invitations_lookup
 ON account_invitations(organization_id, email, role_code, expires_at);
CREATE INDEX IF NOT EXISTS account_invitations_sender
 ON account_invitations(invited_by, created_at);
