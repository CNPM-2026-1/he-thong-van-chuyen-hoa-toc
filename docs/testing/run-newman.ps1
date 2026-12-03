$ErrorActionPreference = "Stop"

$baseUrl = "http://localhost:3000/api/v1"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
$collectionPath = Join-Path $repoRoot "docs/postman/express-delivery-api.postman_collection.json"
$environmentPath = Join-Path $repoRoot "docs/postman/local-backend-integration.postman_environment.json"
$artifactsPath = Join-Path $PSScriptRoot "artifacts"

function Assert-File([string]$path, [string]$label) {
    if (-not (Test-Path $path)) { throw "$label không tồn tại: $path" }
}

function Get-SeedAccessToken([string]$email, [string]$password) {
    $body = @{ identifier = $email; password = $password } | ConvertTo-Json
    $response = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 10
    if (-not $response.accessToken) { throw "Không lấy được access token cho $email" }
    return [string]$response.accessToken
}

Assert-File $collectionPath "Postman collection"
Assert-File $environmentPath "Postman environment"

Write-Host "[1/4] Kiểm tra backend local..." -ForegroundColor Cyan
try {
    $null = Invoke-RestMethod -Uri "$baseUrl/stations?page=1&pageSize=1" -Method Get -TimeoutSec 5
} catch {
    throw "Không gọi được backend tại $baseUrl. Hãy chạy PostgreSQL, migrate, seed và npm run start:dev trong backend trước. Chi tiết: $($_.Exception.Message)"
}

Write-Host "[2/4] Đăng nhập các tài khoản seed..." -ForegroundColor Cyan
$password = "Password123!"
$tokens = @{
    customerAccessToken = (Get-SeedAccessToken "customer@example.com" $password)
    staffAccessToken    = (Get-SeedAccessToken "staff@example.com" $password)
    managerAccessToken  = (Get-SeedAccessToken "manager@example.com" $password)
    adminAccessToken    = (Get-SeedAccessToken "admin@example.com" $password)
}

Write-Host "[3/4] Cài dependency Newman nếu chưa có..." -ForegroundColor Cyan
Push-Location $PSScriptRoot
try {
    if (-not (Test-Path (Join-Path $PSScriptRoot "node_modules/newman/bin/newman.js"))) {
        npm install
        if ($LASTEXITCODE -ne 0) { throw "npm install thất bại." }
    }

    New-Item -ItemType Directory -Force -Path $artifactsPath | Out-Null
    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $jsonReport = Join-Path $artifactsPath "newman-$stamp.json"
    $junitReport = Join-Path $artifactsPath "newman-$stamp.xml"
    $htmlReport = Join-Path $artifactsPath "newman-$stamp.html"
    $newman = Join-Path $PSScriptRoot "node_modules/.bin/newman.cmd"
    Assert-File $newman "Newman CLI"

    Write-Host "[4/4] Chạy 70 request và xuất báo cáo..." -ForegroundColor Cyan
    $newmanArgs = @(
        "run", $collectionPath,
        "--environment", $environmentPath,
        "--env-var", "customerAccessToken=$($tokens.customerAccessToken)",
        "--env-var", "staffAccessToken=$($tokens.staffAccessToken)",
        "--env-var", "managerAccessToken=$($tokens.managerAccessToken)",
        "--env-var", "adminAccessToken=$($tokens.adminAccessToken)",
        "--reporters", "cli,json,junit,htmlextra",
        "--reporter-json-export", $jsonReport,
        "--reporter-junit-export", $junitReport,
        "--reporter-htmlextra-export", $htmlReport,
        "--reporter-htmlextra-skipSensitiveData",
        "--timeout-request", "10000",
        "--timeout-script", "10000"
    )
    & $newman @newmanArgs
    $exitCode = $LASTEXITCODE

    Write-Host ""
    Write-Host "JSON : $jsonReport"
    Write-Host "JUnit: $junitReport"
    Write-Host "HTML : $htmlReport"
    if ($exitCode -ne 0) {
        Write-Warning "Newman có request/assertion Fail. Giữ nguyên report, cập nhật bug log và không sửa expected result chỉ để làm xanh test."
    } else {
        Write-Host "Newman hoàn tất: không có assertion/request Fail." -ForegroundColor Green
    }
    exit $exitCode
}
finally {
    Pop-Location
}
