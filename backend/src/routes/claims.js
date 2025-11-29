const express = require('express');
const router = express.Router();
const db = require('../db');
const { normalize } = require('../utils/normalize');
const { simpleVerifier } = require('../services/verifier');
const { linkToCluster } = require('../services/cluster');

// POST /api/claims
// Body: { text?: string, url?: string, submitter?: string }
router.post('/', (req, res) => {
  const { text, url, submitter } = req.body;
  if (!text && !url) return res.status(400).json({ error: 'text or url required' });

  const original = (text || url || '').toString();
  const normalized = normalize(original);
  const now = Date.now();

  const info = db.prepare('INSERT INTO claims (original_text, normalized_text, url, submitter, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(original, normalized, url || null, submitter || null, now);
  const claimId = info.lastInsertRowid;

  // link to cluster (updates clusters table)
  const clusterId = linkToCluster(normalized, claimId);

  // run verifier, store verdict
  const verdict = simpleVerifier(original, normalized);
  db.prepare('INSERT INTO verdicts (claim_id, label, confidence, evidence, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(claimId, verdict.label, verdict.confidence, JSON.stringify(verdict.evidence), now);

  res.json({ claimId, status: 'done', verdict, clusterId });
});

// GET /api/claims/:id
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const claim = db.prepare('SELECT * FROM claims WHERE id = ?').get(id);
  if (!claim) return res.status(404).json({ error: 'claim not found' });

  const latest = db.prepare('SELECT * FROM verdicts WHERE claim_id = ? ORDER BY created_at DESC LIMIT 1').get(id);
  const history = db.prepare('SELECT * FROM verdicts WHERE claim_id = ? ORDER BY created_at DESC').all(id);
  const parsedHistory = history.map(h => ({ ...h, evidence: JSON.parse(h.evidence || '[]') }));

  res.json({
    claim,
    latestVerdict: latest ? { ...latest, evidence: JSON.parse(latest.evidence || '[]') } : null,
    verdictHistory: parsedHistory
  });
});

module.exports = router;
