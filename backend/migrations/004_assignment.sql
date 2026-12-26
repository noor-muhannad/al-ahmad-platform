-- The organizer asks one member of the team to go. The pilgrim is told only after that person accepts.
ALTER TABLE alerts
  ADD COLUMN assigned_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
  ADD COLUMN assigned_username text NOT NULL DEFAULT '',
  ADD COLUMN assigned_name text NOT NULL DEFAULT '',
  ADD COLUMN assigned_role text NOT NULL DEFAULT '';
