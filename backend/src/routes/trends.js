const express = require('express');
const router = express.Router();
const db = require('../db');
const { getTopClusters, getClusterById } = require('../services/cluster');

// GET /api/trends?limit=20
router.get('/', (req, res) => {
  const limit = parseInt(req.query.limit || '20', 10);
  const rows = getTopClusters(limit);
  const response = rows.map(r => {
    const sample = r.sample_claim_id ? db.prepare('SELECT id, original_text, created_at FROM claims WHERE id = ?').get(r.sample_claim_id) : null;
    return {
      id: r.id,
      headline: r.cluster_text.split(' ').slice(0, 12).join(' '),
      mentionsCount: r.mentions_count,
      firstSeen: new Date(r.first_seen).toISOString(),
      lastSeen: new Date(r.last_seen).toISOString(),
      sampleClaim: sample
    };
  });
  res.json(response);
});

// GET /api/trends/:id
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const cluster = getClusterById(id);
  if (!cluster) return res.status(404).json({ error: 'cluster not found' });

  // fetch claims in this cluster (simple LIKE match)
  const clusterText = cluster.cluster_text;
  const claims = db.prepare('SELECT id, original_text, url, created_at FROM claims WHERE normalized_text LIKE ? ORDER BY created_at DESC LIMIT 100')
    .all(`%${clusterText}%`);

  // time series aggregated by hour (simple)
  const series = db.prepare('SELECT (created_at / 3600000) as hr, COUNT(*) as cnt FROM claims WHERE normalized_text LIKE ? GROUP BY hr ORDER BY hr DESC').all(`%${clusterText}%`);
  const timeSeries = series.map(s => ({ ts: new Date(s.hr * 3600000).toISOString(), count: s.cnt }));

  // top sources: domains from url
  const rows = db.prepare('SELECT url FROM claims WHERE normalized_text LIKE ?').all(`%${clusterText}%`);
  const domainCounts = {};
  for (const r of rows) {
    if (!r.url) continue;
    try {
      const d = new URL(r.url).hostname.replace('www.', '');
      domainCounts[d] = (domainCounts[d] || 0) + 1;
    } catch (e) { /* ignore bad urls */ }
  }
  const topSources = Object.entries(domainCounts).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([domain,count])=>({ domain, count }));

  res.json({
    cluster: {
      id: cluster.id,
      clusterText: cluster.cluster_text,
      mentionsCount: cluster.mentions_count,
      firstSeen: new Date(cluster.first_seen).toISOString(),
      lastSeen: new Date(cluster.last_seen).toISOString()
    },
    claims,
    timeSeries,
    topSources
  });
});

module.exports = router;
