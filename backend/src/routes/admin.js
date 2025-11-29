const express = require('express');
const router = express.Router();
const db = require('../db');

const ADMIN_KEY = process.env.ADMIN_KEY || 'secret';

// Simple middleware to check header x-admin-key
router.use((req, res, next) => {
  const key = req.header('x-admin-key');
  if (!key || key !== ADMIN_KEY) {
    return res.status(401).json({ error: 'unauthorized - provide x-admin-key' });
  }
  next();
});

// POST /api/admin/override
// Body: { claimId, label, note }
router.post('/override', (req, res) => {
  const { claimId, label, note } = req.body;
  if (!claimId || !label) return res.status(400).json({ error: 'claimId and label required' });
  const now = Date.now();
  const evidence = [{ note: note || 'admin override' }];
  db.prepare('INSERT INTO verdicts (claim_id, label, confidence, evidence, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(claimId, label, 1.0, JSON.stringify(evidence), now);
  res.json({ ok: true });
});

module.exports = router;
