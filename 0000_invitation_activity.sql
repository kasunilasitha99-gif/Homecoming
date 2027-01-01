CREATE TABLE invitation_owners (
  invite_id TEXT PRIMARY KEY NOT NULL,
  token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invitation_views (
  invite_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (invite_id, session_id)
);

CREATE TABLE invitation_rsvps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invite_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  attending INTEGER NOT NULL CHECK (attending IN (0, 1)),
  guest_count INTEGER NOT NULL CHECK (guest_count BETWEEN 1 AND 20),
  message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX invitation_rsvps_by_invite ON invitation_rsvps(invite_id, id DESC);