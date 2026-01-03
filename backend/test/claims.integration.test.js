const request = require('supertest');

// Create a mock DB with minimal behavior for integration tests
function createMockDb() {
  const state = { claims: [], verdicts: [], clusters: [], next: { claims: 1, verdicts: 1, clusters: 1 } };

  function prepare(sql) {
    const s = sql.replace(/\s+/g, ' ').trim();

    if (s.startsWith('INSERT INTO claims')) {
      return {
        run: (original_text, normalized_text, url, submitter, created_at) => {
          const id = state.next.claims++;
          const rec = { id, original_text, normalized_text, url, submitter, created_at };
          state.claims.push(rec);
          return { lastInsertRowid: id };
        }
      };
    }

    if (s.startsWith('INSERT INTO verdicts')) {
      return {
        run: (claim_id, label, confidence, evidence, created_at) => {
          const id = state.next.verdicts++;
          const rec = { id, claim_id, label, confidence, evidence, created_at };
          state.verdicts.push(rec);
          return { lastInsertRowid: id };
        }
      };
    }

    if (s.startsWith('INSERT INTO clusters')) {
      return {
        run: (cluster_text, first_seen, last_seen, mentions_count, sample_claim_id) => {
          const id = state.next.clusters++;
          const rec = { id, cluster_text, first_seen, last_seen, mentions_count, sample_claim_id };
          state.clusters.push(rec);
          return { lastInsertRowid: id };
        }
      };
    }

    if (s.startsWith('SELECT * FROM claims WHERE id = ?')) {
      return { get: (id) => state.claims.find(c => c.id === id) || null };
    }

    if (s.includes('JOIN verdicts v')) {
      // verifier similar claim query
      return {
        get: (likePattern) => {
          const norm = (likePattern || '').replace(/%/g, '');
          const found = [...state.claims].reverse().find(c => c.normalized_text && c.normalized_text.includes(norm));
          if (!found) return null;
          const v = state.verdicts.filter(x => x.claim_id === found.id).sort((a,b)=>b.created_at - a.created_at)[0];
          if (!v) return null;
          return { label: v.label, confidence: v.confidence };
        }
      };
    }

    if (s.startsWith('SELECT * FROM verdicts WHERE claim_id = ? ORDER BY created_at DESC LIMIT 1')) {
      return { get: (claimId) => state.verdicts.filter(v=>v.claim_id===claimId).sort((a,b)=>b.created_at - a.created_at)[0] || null };
    }

    if (s.startsWith('SELECT * FROM verdicts WHERE claim_id = ? ORDER BY created_at DESC')) {
      return { all: (claimId) => state.verdicts.filter(v=>v.claim_id===claimId).sort((a,b)=>b.created_at - a.created_at) };
    }

    if (s.startsWith('SELECT id, cluster_text, first_seen, last_seen, mentions_count, sample_claim_id FROM clusters')) {
      return { all: (limit) => state.clusters.sort((a,b)=>b.mentions_count - a.mentions_count).slice(0, limit) };
    }

    if (s.startsWith('SELECT id, original_text, created_at FROM claims WHERE id = ?')) {
      return { get: (id) => {
        const c = state.claims.find(x=>x.id===id); if (!c) return null; return { id: c.id, original_text: c.original_text, created_at: c.created_at };
      }};
    }

    if (s.startsWith('SELECT url FROM claims WHERE normalized_text LIKE ?')) {
      return { all: (likePattern) => {
        const norm = (likePattern || '').replace(/%/g,'');
        return state.claims.filter(c=>c.normalized_text && c.normalized_text.includes(norm)).map(c=>({ url: c.url }));
      }};
    }

    if (s.startsWith('SELECT (created_at / 3600000)')) {
      return { all: (likePattern) => {
        const norm = (likePattern || '').replace(/%/g,'');
        const map = {};
        state.claims.filter(c=>c.normalized_text && c.normalized_text.includes(norm)).forEach(c=>{
          const hr = Math.floor(c.created_at / 3600000);
          map[hr] = (map[hr] || 0) + 1;
        });
        return Object.entries(map).map(([hr,cnt])=>({ hr: Number(hr), cnt }));
      }};
    }

    if (s.startsWith('SELECT id, original_text, url, created_at FROM claims WHERE normalized_text LIKE')) {
      return { all: (likePattern) => {
        const norm = (likePattern || '').replace(/%/g,'');
        return state.claims.filter(c=>c.normalized_text && c.normalized_text.includes(norm)).map(c=>({ id: c.id, original_text: c.original_text, url: c.url, created_at: c.created_at })).sort((a,b)=>b.created_at - a.created_at).slice(0,100);
      }};
    }

    // generic fallback
    return { run: ()=>({ lastInsertRowid: 1 }), get: ()=>null, all: ()=>[] };
  }

  return { prepare };
}

describe('Claims integration', () => {
  let app;

  beforeEach(() => {
    jest.resetModules();
    const mockDb = createMockDb();
    jest.doMock('../src/db', () => mockDb);
    app = require('../server');
  });

  test('POST /api/claims then GET /api/claims/:id', async () => {
    const payload = { text: 'Vaccines contain microchips - this is fake' };
    const post = await request(app).post('/api/claims').send(payload).set('Accept','application/json');
    expect(post.statusCode).toBe(200);
    expect(post.body.claimId).toBeDefined();
    expect(post.body.verdict).toBeDefined();

    const id = post.body.claimId;
    const get = await request(app).get(`/api/claims/${id}`);
    expect(get.statusCode).toBe(200);
    expect(get.body.claim).toBeDefined();
    expect(get.body.latestVerdict).toBeDefined();
    expect(Array.isArray(get.body.verdictHistory)).toBe(true);
    expect(get.body.verdictHistory.length).toBeGreaterThanOrEqual(1);
  });
});
