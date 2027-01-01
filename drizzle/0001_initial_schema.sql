
CREATE TABLE IF NOT EXISTS invitation_links (
    short_id TEXT PRIMARY KEY NOT NULL,
    invite_id TEXT NOT NULL,
    invite_data TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS invitation_links_by_invite
ON invitation_links (invite_id);

CREATE TABLE IF NOT EXISTS guest_responses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invite_id TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    attendance TEXT NOT NULL,
    guest_count INTEGER DEFAULT 1,
    message TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS guest_responses_by_invite
ON guest_responses (invite_id);

CREATE TABLE IF NOT EXISTS anonymous_views (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invite_id TEXT NOT NULL,
    viewed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS anonymous_views_by_invite
ON anonymous_views (invite_id);
