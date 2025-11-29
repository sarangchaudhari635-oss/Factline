const db = require('../db');
const { tokenOverlap } = require('./verifier');

const THRESH = 0.45; // simple threshold for hackathon

function findBestCluster(normText) {
  const clusters = db.prepare('SELECT id, cluster_text, mentions_count FROM clusters').all();
  let best = null, score = 0;
  for (const c of clusters) {
    const s = tokenOverlap(normText, c.cluster_text);
    if (s > score) { score = s; best = c; }
  }
  if (best && score >= THRESH) return { id: best.id, score };
  return null;
}

function linkToCluster(normText, claimId) {
  const now = Date.now();
  const best = findBestCluster(normText);
  if (best) {
    db.prepare('UPDATE clusters SET last_seen = ?, mentions_count = mentions_count + 1 WHERE id = ?')
      .run(now, best.id);
    return best.id;
  } else {
    const info = db.prepare('INSERT INTO clusters (cluster_text, first_seen, last_seen, mentions_count, sample_claim_id) VALUES (?, ?, ?, ?, ?)')
      .run(normText, now, now, 1, claimId || null);
    return info.lastInsertRowid;
  }
}

function getTopClusters(limit = 20) {
  return db.prepare('SELECT id, cluster_text, first_seen, last_seen, mentions_count, sample_claim_id FROM clusters ORDER BY mentions_count DESC LIMIT ?').all(limit);
}

function getClusterById(id) {
  return db.prepare('SELECT * FROM clusters WHERE id = ?').get(id);
}

module.exports = { linkToCluster, getTopClusters, getClusterById };
