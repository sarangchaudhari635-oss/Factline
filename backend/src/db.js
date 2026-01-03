const path = require('path');

let db;
try {
  const Database = require('better-sqlite3');
  const DB_PATH = path.join(__dirname, '..', 'data.db');
  db = new Database(DB_PATH);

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
} catch (err) {
  // During tests or environments where better-sqlite3 can't be compiled,
  // provide a lightweight in-memory mock that implements the minimal
  // interface used by the app: exec, pragma, prepare().run/get/all
  console.warn('better-sqlite3 unavailable, using in-memory mock DB');
  const mockData = { claims: [], verdicts: [], clusters: [] };
  db = {
    exec: () => {},
    pragma: () => {},
    prepare: (sql) => ({
      run: (..._args) => ({ lastInsertRowid: 1 }),
      get: (..._args) => null,
      all: (..._args) => []
    })
  };
}

module.exports = db;
