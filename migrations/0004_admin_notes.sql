CREATE TABLE IF NOT EXISTS admin_users (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_notes (
  id TEXT PRIMARY KEY,
  author_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE INDEX IF NOT EXISTS admin_notes_visible_idx
  ON admin_notes(deleted_at, updated_at DESC);

CREATE TABLE IF NOT EXISTS admin_notes_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0)
);

INSERT OR IGNORE INTO admin_notes_meta (id, revision) VALUES (1, 0);

CREATE TRIGGER IF NOT EXISTS admin_notes_revision_after_insert
AFTER INSERT ON admin_notes
BEGIN
  UPDATE admin_notes_meta SET revision = revision + 1 WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS admin_notes_revision_after_update
AFTER UPDATE ON admin_notes
BEGIN
  UPDATE admin_notes_meta SET revision = revision + 1 WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS admin_notes_revision_after_delete
AFTER DELETE ON admin_notes
BEGIN
  UPDATE admin_notes_meta SET revision = revision + 1 WHERE id = 1;
END;

INSERT OR IGNORE INTO admin_users (user_id, created_at)
SELECT id, unixepoch() * 1000
FROM users
WHERE id = 'usr_6bef6f5d475d708d';
