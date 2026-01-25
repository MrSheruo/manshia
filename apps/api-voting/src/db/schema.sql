CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'user');
CREATE TYPE user_status AS ENUM ('active', 'banned');

CREATE TYPE poll_status AS ENUM ('open', 'closed');
CREATE TYPE vote_type AS ENUM ('single_choice', 'points_allocation');

CREATE TABLE address_areas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar     TEXT NOT NULL UNIQUE,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_by  UUID NULL, -- FK هيتضاف بعد users
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX address_areas_active_idx ON address_areas(is_active);


CREATE TABLE users (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  full_name_ar      TEXT NOT NULL CHECK (char_length(full_name_ar) BETWEEN 4 AND 120),

  email             TEXT NULL,
  phone             TEXT NULL, -- E.164 (مثال: +2010...)

  password_hash     TEXT NOT NULL,

  national_id_hash  TEXT NOT NULL UNIQUE,
  national_id_last4 TEXT NOT NULL CHECK (char_length(national_id_last4) = 4),
  birth_date        DATE NOT NULL,

  address_area_id   UUID NULL REFERENCES address_areas(id),
  address_details   TEXT NULL,

  role              user_role NOT NULL DEFAULT 'user',

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Email unique (case-insensitive) مع السماح بـ NULL
CREATE UNIQUE INDEX users_email_lower_uniq
  ON users (lower(email))
  WHERE email IS NOT NULL;

-- Phone unique مع السماح بـ NULL
CREATE UNIQUE INDEX users_phone_uniq
  ON users (phone)
  WHERE phone IS NOT NULL;

CREATE INDEX users_role_idx ON users(role);
CREATE INDEX users_address_area_idx ON users(address_area_id);
CREATE INDEX users_created_at_idx ON users(created_at);

-- single active session per user
CREATE TABLE sessions (
  user_id     UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL
);

ALTER TABLE address_areas
  ADD CONSTRAINT address_areas_created_by_fk
  FOREIGN KEY (created_by) REFERENCES users(id);


CREATE TABLE polls (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 200),
  description  TEXT NOT NULL DEFAULT '',

  vote_type    vote_type NOT NULL,
  points_total SMALLINT,

  status       poll_status NOT NULL DEFAULT 'open',
  created_by   UUID NOT NULL REFERENCES users(id),

  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at    TIMESTAMPTZ,

  CHECK (
    (vote_type = 'points_allocation' AND points_total IS NOT NULL AND points_total > 0)
    OR
    (vote_type = 'single_choice' AND points_total IS NULL)
  )
);

CREATE INDEX polls_status_idx ON polls(status);
CREATE INDEX polls_created_at_idx ON polls(created_at);

CREATE TABLE poll_options (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id     UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  label       TEXT NOT NULL CHECK (char_length(label) BETWEEN 1 AND 200),
  sort_order  INT NOT NULL DEFAULT 0
);

CREATE INDEX poll_options_poll_id_idx ON poll_options(poll_id);

CREATE TABLE votes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id    UUID NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (poll_id, user_id)
);

CREATE INDEX votes_poll_id_idx ON votes(poll_id);
CREATE INDEX votes_user_id_idx ON votes(user_id);
CREATE INDEX votes_poll_created_idx ON votes(poll_id, created_at);

CREATE TABLE vote_single_choice (
  vote_id   UUID PRIMARY KEY REFERENCES votes(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES poll_options(id)
);

CREATE INDEX vsc_option_id_idx ON vote_single_choice(option_id);

CREATE TABLE vote_point_allocations (
  vote_id   UUID NOT NULL REFERENCES votes(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES poll_options(id),
  points    SMALLINT NOT NULL CHECK (points >= 0),
  PRIMARY KEY (vote_id, option_id)
);

CREATE INDEX vpa_option_id_idx ON vote_point_allocations(option_id);
CREATE INDEX vpa_vote_id_idx ON vote_point_allocations(vote_id);


CREATE TABLE audit_logs (
  id         BIGSERIAL PRIMARY KEY,
  actor_id   UUID REFERENCES users(id),
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  UUID,
  meta       JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_created_at_idx ON audit_logs(created_at);
CREATE INDEX audit_logs_actor_idx ON audit_logs(actor_id);
