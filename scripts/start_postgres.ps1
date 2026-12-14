# Starts the local user-space PostgreSQL 17 instance on localhost:5432 (no Docker).
$pgRoot = "C:\Users\anshv\pgsql"
$bin = "$pgRoot\pgsql\bin"
$data = "$pgRoot\pgdata"

& "$bin\pg_isready.exe" -h localhost -p 5432 -U postgres *> $null
if ($LASTEXITCODE -ne 0) {
    & "$bin\pg_ctl.exe" -D $data -l "$pgRoot\postgres.log" -o "-p 5432" start
}
& "$bin\pg_isready.exe" -h localhost -p 5432 -U postgres
