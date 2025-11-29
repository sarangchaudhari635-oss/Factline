# FactLine Backend

Small Express backend for FactLine. This document explains how to run and test the API locally.

Prerequisites
- Node.js 16+ (Node 22 works too)
- npm

Quick start
1. Install dependencies:

```powershell
cd backend
npm install
```

2. Create `.env` in `backend/` (a sample already exists). Required variables:

```
ADMIN_KEY=mysecret
PERPLEXITY_API_KEY=...
NEWS_API_KEY=...
```

3. Start the server (development):

```powershell
npm run dev
# or production
npm start
```

API endpoints
- POST `/api/claims` — submit a claim JSON `{ "text": "..." }`.
- GET `/api/claims/:id` — retrieve a claim and verdict history.
- GET `/api/trends` — list trending claim clusters.
- GET `/health` — health check.

Examples
PowerShell (no additional tools required):

```powershell
# POST a claim
Invoke-RestMethod -Uri 'http://localhost:3000/api/claims' -Method POST -ContentType 'application/json' -Body '{"text":"Vaccines contain microchips - this is fake"}' | ConvertTo-Json -Depth 5

# GET a claim
Invoke-RestMethod -Uri 'http://localhost:3000/api/claims/1' -Method GET | ConvertTo-Json -Depth 5

# Health
Invoke-RestMethod -Uri 'http://localhost:3000/health' -Method GET
```

Bash / WSL (curl + jq recommended):

```bash
curl -s -X POST http://localhost:3000/api/claims \
  -H "Content-Type: application/json" \
  -d '{"text":"Vaccines contain microchips - this is fake"}' | jq
```

Test scripts
- `scripts/test-api.ps1` — PowerShell script that hits the API endpoints and prints responses.
- `scripts/test-api.sh` — Bash script for systems with `curl` and `jq`.

Notes
- `.env` is loaded by `dotenv` from `server.js`.
- Add any secrets to `.env` and never commit `.env` to git. `.gitignore` already excludes it.

If you want, I can also add a Postman collection or GitHub Actions workflow for CI tests.
