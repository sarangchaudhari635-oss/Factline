#!/usr/bin/env bash
BASE='http://localhost:3000'
echo "Testing FactLine API at $BASE"

echo "\n== GET /health =="
curl -s $BASE/health | jq || true

echo "\n== POST /api/claims =="
curl -s -X POST $BASE/api/claims -H "Content-Type: application/json" -d '{"text":"5G causes COVID"}' | jq || true

echo "\n== GET /api/trends =="
curl -s $BASE/api/trends | jq || true

echo "\nSmoke tests finished."
