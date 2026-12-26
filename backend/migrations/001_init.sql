-- Al Ahmad: first PostgreSQL schema.
CREATE TABLE campaigns (
  id text PRIMARY KEY,
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  hotel text NOT NULL DEFAULT '',
  gathering text NOT NULL DEFAULT '',
  hotel_lat double precision, hotel_lng double precision,
  gathering_lat double precision, gathering_lng double precision,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  role text NOT NULL CHECK (role IN ('pilgrim','contractor','maleGuide','femaleGuide','admin')),
  campaign_id text REFERENCES campaigns(id) ON DELETE SET NULL,
  age smallint CHECK (age BETWEEN 1 AND 120),
  gender text NOT NULL DEFAULT '',
  -- Sealed with DATA_KEY (AES-256-GCM) before they reach the database.
  illness text NOT NULL DEFAULT '',
  medications text NOT NULL DEFAULT '',
  -- NULL: this account signs in with a card only.
  password_hash text,
  must_change_password boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX accounts_campaign ON accounts (campaign_id, role, display_name);
CREATE INDEX accounts_order ON accounts (display_name, id);

CREATE TABLE profiles (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  name_ar text NOT NULL DEFAULT '', name_en text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '', room text NOT NULL DEFAULT '',
  passport text NOT NULL DEFAULT '',   -- sealed
  conditions text NOT NULL DEFAULT '', -- sealed
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Only a SHA-256 of each session and login card is kept, so a leaked backup cannot be used to sign in.
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_account ON sessions (account_id);
CREATE INDEX sessions_expiry ON sessions (expires_at);

CREATE TABLE login_cards (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);

-- The wristband code is printed in public and opens only a "call the guide" page.
CREATE TABLE wristbands (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE alerts (
  id text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  campaign_id text REFERENCES campaigns(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('lost','medical')),
  person text NOT NULL,
  notes text NOT NULL DEFAULT '',
  stage smallint NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 3),
  resolved boolean NOT NULL DEFAULT false,
  location text NOT NULL DEFAULT '',
  lat double precision, lng double precision, accuracy real,
  location_captured_at timestamptz,
  pressed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz
);
CREATE INDEX alerts_owner ON alerts (account_id, created_at DESC);
CREATE INDEX alerts_campaign ON alerts (campaign_id, resolved, created_at DESC);
CREATE INDEX alerts_all ON alerts (resolved, created_at DESC);

CREATE TABLE announcement_reads (
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  announcement_id text NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, announcement_id)
);

CREATE TABLE push_subscriptions (
  endpoint text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  p256dh text NOT NULL, auth text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX push_account ON push_subscriptions (account_id);

-- Who did or viewed what. Names are kept as text so the record survives account deletion.
CREATE TABLE audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor text NOT NULL,
  actor_role text NOT NULL,
  action text NOT NULL,
  target text NOT NULL DEFAULT '',
  campaign_id text
);
CREATE INDEX audit_time ON audit_log (at DESC);
