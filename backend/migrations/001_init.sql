-- SkillVerse M2 PostgreSQL Schema (Supabase / Portable Postgres)

CREATE TABLE IF NOT EXISTS coop_rooms (
  id UUID PRIMARY KEY,
  invite_token_hash TEXT NOT NULL UNIQUE,
  scenario_slug TEXT NOT NULL,
  seed BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting', -- waiting | active | completed | expired
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS coop_room_events (
  id BIGSERIAL PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES coop_rooms(id) ON DELETE CASCADE,
  role TEXT NOT NULL, -- app | infra
  event_type TEXT NOT NULL, -- action | chat | diagnosis
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coop_rooms_expires_at ON coop_rooms(expires_at);
CREATE INDEX IF NOT EXISTS idx_coop_room_events_room_id ON coop_room_events(room_id);

CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGSERIAL PRIMARY KEY,
  event_name TEXT NOT NULL,
  scenario_slug TEXT,
  properties JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
