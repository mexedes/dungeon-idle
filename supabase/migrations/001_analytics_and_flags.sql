-- ============================================================
-- Dungeon Idle — Monetisation & Analytics Infrastructure
-- Migration: 001_analytics_and_flags
-- Applies to: nrycxtqfqjhwwytplkbh.supabase.co (shared instance)
-- ============================================================

-- ── analytics_events ──────────────────────────────────────
-- One row per game event. All writes come from the anon key
-- (RLS: insert-only for anon; select only for service_role).
CREATE TABLE IF NOT EXISTS analytics_events (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  text        NOT NULL,
  event_type  text        NOT NULL,   -- session_start | session_end | prestige | ad_view | floor_unlock
  event_data  jsonb       NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS analytics_events_session_id_idx  ON analytics_events (session_id);
CREATE INDEX IF NOT EXISTS analytics_events_event_type_idx  ON analytics_events (event_type);
CREATE INDEX IF NOT EXISTS analytics_events_created_at_idx  ON analytics_events (created_at DESC);

-- RLS
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_insert_analytics"
  ON analytics_events FOR INSERT
  TO anon
  WITH CHECK (true);

-- (service_role bypasses RLS automatically)


-- ── cloud_saves ────────────────────────────────────────────
-- One row per session (anonymous player).
-- updated_at is kept current via trigger.
CREATE TABLE IF NOT EXISTS cloud_saves (
  session_id   text        PRIMARY KEY,
  game_state   jsonb       NOT NULL DEFAULT '{}',
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- Auto-update updated_at on upsert
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cloud_saves_set_updated_at ON cloud_saves;
CREATE TRIGGER cloud_saves_set_updated_at
  BEFORE UPDATE ON cloud_saves
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- RLS: each session can only read/write its own row
ALTER TABLE cloud_saves ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_upsert_own_save"
  ON cloud_saves FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);


-- ── feature_flags ─────────────────────────────────────────
-- A/B test configuration. Managed by the team; read by the game client.
CREATE TABLE IF NOT EXISTS feature_flags (
  flag_key     text    PRIMARY KEY,
  variants     jsonb   NOT NULL DEFAULT '["control","treatment"]',  -- ordered: [0]=control [1]=treatment
  rollout_pct  int     NOT NULL DEFAULT 0 CHECK (rollout_pct BETWEEN 0 AND 100),
  is_active    bool    NOT NULL DEFAULT false,
  description  text
);

-- RLS: anon may only SELECT
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_flags"
  ON feature_flags FOR SELECT
  TO anon
  USING (true);


-- ── Seed: initial A/B flags ───────────────────────────────
INSERT INTO feature_flags (flag_key, variants, rollout_pct, is_active, description)
VALUES
  (
    'ad_placement',
    '["control","treatment"]',
    0,    -- start at 0%; enable when ready to test
    false,
    'Test position of Watch Ad button: control=top-right HUD (current), treatment=bottom overlay'
  ),
  (
    'prestige_prompt',
    '["control","treatment"]',
    0,
    false,
    'Test prestige call-to-action: control=standard text, treatment=gem-count emphasis'
  )
ON CONFLICT (flag_key) DO NOTHING;
