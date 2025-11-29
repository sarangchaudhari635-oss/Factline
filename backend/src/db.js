const Database = require('better-sqlite3');
const path = require('path');
const DB_PATH = path.join(__dirname, '..', 'data.db');
const db = new Database(DB_PATH);

// use WAL for better concurrency during demo
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS claims (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  original_text TEXT,
  normalized_text TEXT,
  url TEXT,
  submitter TEXT,
  language TEXT,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS verdicts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  claim_id INTEGER,
  label TEXT,
  confidence REAL,
  evidence TEXT,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS clusters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cluster_text TEXT,
  first_seen INTEGER,
  last_seen INTEGER,
  mentions_count INTEGER,
  sample_claim_id INTEGER
);
`);

module.exports = db;
