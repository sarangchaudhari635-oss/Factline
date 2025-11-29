const db = require('../db');
const path = require('path');
let RULES = [];
try {
  RULES = require('./rules.json');
} catch (e) {
  // rules may not exist yet
  RULES = [];
}

// token overlap helper (used by cluster service too)
function tokenOverlap(a, b) {
  if (!a || !b) return 0;
  const sa = new Set(a.split(' ').filter(Boolean));
  const sb = new Set(b.split(' ').filter(Boolean));
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const x of sa) if (sb.has(x)) inter++;
  return inter / Math.max(sa.size, sb.size);
}

// naive rule-based verifier
function simpleVerifier(originalText, normText) {
  const lt = originalText ? originalText.toLowerCase() : '';
  const nlt = normText ? normText.toLowerCase() : '';

  // 1) Check explicit rules first (highest priority)
  for (const r of RULES) {
    try {
      if (r.matchType === 'exact_normalized' && nlt === r.pattern.toLowerCase()) {
        return { label: r.label, confidence: r.confidence, evidence: [{ note: r.note || 'Matched explicit rule.' }] };
      }
      if (r.matchType === 'contains' && (lt.includes(r.pattern.toLowerCase()) || nlt.includes(r.pattern.toLowerCase()))) {
        return { label: r.label, confidence: r.confidence, evidence: [{ note: r.note || 'Matched explicit rule (contains).'}] };
      }
      if (r.matchType === 'regex') {
        const re = new RegExp(r.pattern, 'i');
        if (re.test(lt) || re.test(nlt)) {
          return { label: r.label, confidence: r.confidence, evidence: [{ note: r.note || 'Matched explicit regex rule.' }] };
        }
      }
    } catch (e) {
      // ignore rule errors
      continue;
    }
  }

  // fallback heuristic scoring
  const falseKeywords = ['fake', 'hoax', 'not true', 'false', 'photoshopped', 'debunked'];
  const trueKeywords = ['confirmed', 'official', 'report', 'study', 'announced', 'confirmed by'];
  let score = 0.5;
  for (const k of falseKeywords) if (lt.includes(k)) score -= 0.25;
  for (const k of trueKeywords) if (lt.includes(k)) score += 0.25;

  // nudge based on similar past verified claim (if exists)
  const similar = db.prepare(`
    SELECT v.label, v.confidence FROM claims c
    JOIN verdicts v ON v.claim_id = c.id
    WHERE c.normalized_text LIKE ?
    ORDER BY v.created_at DESC LIMIT 1
  `).get(`%${normText}%`);

  if (similar) {
    if (similar.label === 'false') score = Math.max(0.05, score - 0.15);
    if (similar.label === 'true') score = Math.min(0.95, score + 0.15);
  }

  let label = 'unverifiable';
  if (score >= 0.7) label = 'true';
  else if (score <= 0.3) label = 'false';

  const evidence = [];
  if (label === 'true') evidence.push({ note: 'Contains confirming keywords or matches previously confirmed claims.' });
  if (label === 'false') evidence.push({ note: 'Contains false/hoax keywords or matches previously debunked claims.' });
  if (label === 'unverifiable') evidence.push({ note: 'Insufficient high-confidence signals; flagged for review.' });

  return { label, confidence: Math.round(score * 100) / 100, evidence };
}

module.exports = { tokenOverlap, simpleVerifier };
