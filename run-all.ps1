# HMS Unified Orchestrator
$env:HMS_JWT_SECRET = 'HMS_SUPER_SECRET_KEY_FOR_JWT_VALIDATION_123'
$env:MAVEN_OPTS = '-Xmx128m'
$mvnw = "$PSScriptRoot\discovery-service\mvnw.cmd"

Clear-Host
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "   HEALTHCARE MANAGEMENT SYSTEM - STARTUP      " -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan

# 0. Infrastructure Cleanup
Write-Host " [STEP 0] Infrastructure Cleanup" -ForegroundColor Yellow
$hmsPorts = @(8761, 8080, 8081, 8082, 8083, 8094, 8085, 8091, 8087, 8088, 8089, 8090, 8092, 4200, 9000)
foreach ($port in $hmsPorts) {
    $pids = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
    foreach ($p in $pids) {
        Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
        Write-Host "  - Freed port $port (PID $p)" -ForegroundColor Gray
    }
}
Get-Process -Name "java", "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Write-Host " ✅ Environment is clean." -ForegroundColor Green

# 1. Database Check
Write-Host "`n [STEP 1] Database Check" -ForegroundColor Yellow
Start-Service -Name "MySQL80" -ErrorAction SilentlyContinue
$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
if (Test-Path $mysqlExe) {
    $mysqlCheck = & $mysqlExe -u root -proot -e "SELECT 1" 2>$null
    if ($LASTEXITCODE -eq 0) { Write-Host " ✅ MySQL 8 is UP" -ForegroundColor Green }
}

# 2. Service Orchestration
Write-Host "`n [STEP 2] Microservice Orchestration" -ForegroundColor Yellow

# Discovery Engine (Silent)
Write-Host "  > Booting Discovery Engine..." -ForegroundColor Gray
Start-Process powershell -ArgumentList "-WindowStyle Hidden", "-Command", "cd '$PSScriptRoot\discovery-service'; & '$mvnw' spring-boot:run -DskipTests"
while (-not (Test-NetConnection -ComputerName localhost -Port 8761 -WarningAction SilentlyContinue).TcpTestSucceeded) { Start-Sleep -Seconds 1 }
Write-Host "  ✅ Discovery Engine Active" -ForegroundColor Green

# Sequential Services
$services = @(
    @("auth-service", 8082),
    @("api-gateway", 8080),
    @("patient-service", 8081),
    @("doctor-service", 8083),
    @("appointment-service", 8094),
    @("billing-service", 8088),
    @("lab-service", 8087),
    @("medical-records-service", 8085),
    @("notification-service", 8089),
    @("pharmacy-service", 8091),
    @("queue-service", 8092),
    @("reporting-service", 8090)
)

foreach ($srv in $services) {
    $name = $srv[0]; $port = $srv[1]
    Write-Host "  > Starting $name..." -ForegroundColor Gray
    Start-Process powershell -ArgumentList "-WindowStyle Hidden", "-Command", "cd '$PSScriptRoot\$name'; & '$mvnw' spring-boot:run -DskipTests"
    
    $up = $false
    for ($i = 0; $i -lt 45; $i++) {
        if ((Test-NetConnection -ComputerName localhost -Port $port -WarningAction SilentlyContinue).TcpTestSucceeded) {
            $up = $true
            Write-Host "  ✅ $name is UP" -ForegroundColor Green
            break
        }
        Start-Sleep -Seconds 3
    }
}

# 3. User Interface
Write-Host "`n [STEP 3] User Interface" -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend-angular'; npm start" -WindowStyle Minimized
Write-Host " ✅ Dashboard starting (http://localhost:4200)" -ForegroundColor Green

# 4. Analysis Tools
Write-Host "`n [STEP 4] Quality Analysis" -ForegroundColor Yellow
$sonarPath = "C:\Sonarqube\sonarqube-9.9.0.65466\bin\windows-x86-64\StartSonar.bat"
if (Test-Path $sonarPath) {
    Start-Process powershell -ArgumentList "-Command", "Start-Process '$sonarPath' -WindowStyle Minimized"
    Write-Host " ✅ SonarQube initialized" -ForegroundColor Green
}

Write-Host "`n===============================================" -ForegroundColor Cyan
Write-Host "   SYSTEM IS READY              " -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan
