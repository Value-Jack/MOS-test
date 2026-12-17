-- Cloudflare D1 schema for Pocket Instruct TTS (ManiTTS) MOS Listening Test
-- Apply with: wrangler d1 execute mos-test-db --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS submissions (
  submission_id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  rater_id TEXT NOT NULL,
  rater_name TEXT DEFAULT '',
  prolific_pid TEXT DEFAULT '',
  english_level TEXT DEFAULT '',
  headphone TEXT DEFAULT '',
  lang TEXT DEFAULT 'zh',
  set_id INTEGER NOT NULL,
  duration_sec REAL NOT NULL,
  repeat_diff_n REAL,
  repeat_diff_s REAL,
  qc_flag TEXT NOT NULL DEFAULT 'ok',
  user_agent TEXT DEFAULT '',
  ip_hash TEXT DEFAULT '',
  raw_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id TEXT NOT NULL,
  set_id INTEGER NOT NULL,
  benchmark TEXT NOT NULL,
  item_id TEXT NOT NULL,
  tier TEXT NOT NULL,
  system_id TEXT NOT NULL,
  is_repeat INTEGER NOT NULL DEFAULT 0,
  display_order INTEGER NOT NULL,
  n_mos INTEGER NOT NULL,
  s_mos INTEGER NOT NULL,
  sim_mos INTEGER,
  play_count INTEGER NOT NULL DEFAULT 0,
  played_sec REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (submission_id) REFERENCES submissions(submission_id)
);

CREATE INDEX IF NOT EXISTS idx_ratings_sub ON ratings(submission_id);
CREATE INDEX IF NOT EXISTS idx_ratings_bm_sys ON ratings(benchmark, system_id, is_repeat);
CREATE INDEX IF NOT EXISTS idx_submissions_set_qc ON submissions(set_id, qc_flag);
