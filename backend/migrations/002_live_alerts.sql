-- Phase 3: who is on the way, escalation, reports by the team, and the last known place.
ALTER TABLE alerts
  ADD COLUMN responder_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
  ADD COLUMN responder_name text NOT NULL DEFAULT '',
  ADD COLUMN responder_role text NOT NULL DEFAULT '',
  ADD COLUMN accepted_at timestamptz,
  ADD COLUMN reported_by text NOT NULL DEFAULT '',
  -- 'women': the female guides and the organizer were told first. 'team': the whole team was told.
  ADD COLUMN audience text NOT NULL DEFAULT 'team' CHECK (audience IN ('women', 'team')),
  ADD COLUMN escalate_at timestamptz,
  ADD COLUMN escalated_at timestamptz;
CREATE INDEX alerts_to_escalate ON alerts (escalate_at) WHERE escalate_at IS NOT NULL;

-- One row per pilgrim: each new place replaces the one before. No history is kept.
CREATE TABLE last_places (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  lat double precision NOT NULL, lng double precision NOT NULL, accuracy real NOT NULL DEFAULT 0,
  captured_at timestamptz NOT NULL
);
