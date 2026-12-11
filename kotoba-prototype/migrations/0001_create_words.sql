CREATE TABLE IF NOT EXISTS words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reading TEXT NOT NULL,
  written TEXT NOT NULL,
  meaning TEXT NOT NULL,
  explanation TEXT NOT NULL,
  level TEXT NOT NULL,
  group_name TEXT NOT NULL,
  initial TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(reading, written)
);
CREATE INDEX IF NOT EXISTS idx_words_initial ON words(initial);
CREATE INDEX IF NOT EXISTS idx_words_level ON words(level);
CREATE INDEX IF NOT EXISTS idx_words_group ON words(group_name);
