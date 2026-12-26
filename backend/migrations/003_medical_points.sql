-- One official list for everyone. The admin replaces it as a whole when a new season's list is published.
CREATE TABLE medical_list (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  version integer NOT NULL DEFAULT 0,
  source text NOT NULL DEFAULT '',
  points jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO medical_list DEFAULT VALUES;
