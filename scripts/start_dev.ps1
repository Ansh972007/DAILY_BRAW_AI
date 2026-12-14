# Starts PostgreSQL 17, FastAPI backend (port 8000), and Vite storefront (port 5173) without Docker.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "1/3 Checking PostgreSQL 17 on port 5432..."
& "$PSScriptRoot\start_postgres.ps1"

$port8000 = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
if (-not $port8000) {
    Write-Host "2/3 Starting FastAPI backend on http://127.0.0.1:8000 ..."
    Start-Process -FilePath "$root\.venv\Scripts\python.exe" `
        -ArgumentList "-m", "uvicorn", "backend.app:app", "--host", "127.0.0.1", "--port", "8000" `
        -WorkingDirectory $root
} else {
    Write-Host "2/3 FastAPI backend already listening on port 8000."
}

Write-Host "3/3 Starting Vite frontend on http://localhost:5173 ..."
Set-Location "$root\UI"
npm run dev
