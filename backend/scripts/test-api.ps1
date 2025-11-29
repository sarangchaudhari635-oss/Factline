# PowerShell smoke test for FactLine backend
param(
    [string]$Base = 'http://localhost:3000'
)

Write-Host "Testing FactLine API at $Base`n"

# Health
Write-Host "== GET /health =="
try {
    Invoke-RestMethod -Uri "$Base/health" -Method GET | ConvertTo-Json -Depth 3
} catch {
    Write-Host "Error: $_"
}
Write-Host "`n"

# POST /api/claims
Write-Host "== POST /api/claims =="
$body = '{"text":"5G causes COVID"}'
try {
    Invoke-RestMethod -Uri "$Base/api/claims" -Method POST -ContentType 'application/json' -Body $body | ConvertTo-Json -Depth 5
} catch {
    Write-Host "Error: $_"
}
Write-Host "`n"

# GET latest claim (attempt id 1..20)
Write-Host "== GET /api/claims/:id (sample) =="
for ($i = 1; $i -le 20; $i++) {
    try {
        $res = Invoke-RestMethod -Uri "$Base/api/claims/$i" -Method GET -ErrorAction Stop
        Write-Host "Found claim id $i`n"
        $res | ConvertTo-Json -Depth 4
        break
    } catch {
        # ignore and try next id
    }
}
Write-Host "`n"

# GET trends
Write-Host "== GET /api/trends =="
try {
    Invoke-RestMethod -Uri "$Base/api/trends" -Method GET | ConvertTo-Json -Depth 4
} catch {
    Write-Host "Error: $_"
}

Write-Host "`nSmoke tests finished."