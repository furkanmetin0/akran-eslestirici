# KöprüAçık: backend ve frontend'i doğru klasörlerde, ayrı pencerelerde başlatır.
# Kullanım (ana klasörde):  .\baslat.ps1
# İlk çalıştırmada eksik kurulumları (Python sanal ortamı, npm paketleri) kendisi yapar.

$ErrorActionPreference = "Stop"
$kok = $PSScriptRoot
$backend = Join-Path $kok "backend"
$frontend = Join-Path $kok "frontend"

Write-Host "KöprüAçık başlatılıyor..." -ForegroundColor Cyan

# 1. 8000 ve 5173 portlarında eski bir süreç kaldıysa kapat.
$eski = Get-NetTCPConnection -LocalPort 8000, 5173 -State Listen -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique
foreach ($id in $eski) {
    Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
    Write-Host "  Eski süreç kapatıldı (PID $id)"
}

# 2. Backend: sanal ortam yoksa kur.
$python = Join-Path $backend ".venv\Scripts\python.exe"
if (-not (Test-Path $python)) {
    Write-Host "  Python sanal ortamı kuruluyor (ilk seferde 1-2 dakika)..."
    Push-Location $backend
    python -m venv .venv
    & $python -m pip install -q -r requirements.txt
    Pop-Location
}

# 3. Frontend: npm paketleri yoksa kur.
if (-not (Test-Path (Join-Path $frontend "node_modules"))) {
    Write-Host "  npm paketleri kuruluyor (ilk seferde 1-2 dakika)..."
    Push-Location $frontend
    npm install
    Pop-Location
}

# 4. Her sunucuyu kendi penceresinde, kendi klasöründe aç.
Start-Process powershell -WorkingDirectory $backend -ArgumentList @(
    "-NoExit", "-Command",
    "`$Host.UI.RawUI.WindowTitle = 'KöprüAçık backend'; & '.\.venv\Scripts\python.exe' -m uvicorn main:app --reload"
)
Start-Process powershell -WorkingDirectory $frontend -ArgumentList @(
    "-NoExit", "-Command",
    "`$Host.UI.RawUI.WindowTitle = 'KöprüAçık frontend'; npm run dev -- --host"
)

# 5. Backend hazır olunca tarayıcıyı aç.
Write-Host "  Sunucular açılıyor..."
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
        $saglik = Invoke-RestMethod "http://127.0.0.1:8000/api/saglik" -TimeoutSec 2
        if ($saglik.surum -eq "kopruacik-mvp") { break }
    } catch { }
}
Start-Sleep -Seconds 2
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "Hazır." -ForegroundColor Green
Write-Host "  Bilgisayar: http://localhost:5173"
Write-Host "  Telefon:    frontend penceresindeki 'Network' adresi (aynı Wi-Fi)"
Write-Host "  API belgesi: http://localhost:8000/docs"
Write-Host "Kapatmak için iki pencerede de Ctrl + C yapıp pencereyi kapat."
