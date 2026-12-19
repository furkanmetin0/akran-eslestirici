# KöprüAçık: backend ve frontend'i doğru klasörlerde, ayrı pencerelerde başlatır.
# Kullanım (ana klasörde):  .\baslat.ps1
#   .\baslat.ps1 -Ag   Aynı Wi-Fi'deki telefonlar için: arayüzü derler, her şeyi tek porttan (8000) ağa açar.
# İlk çalıştırmada eksik kurulumları (Python sanal ortamı, npm paketleri) kendisi yapar.

param([switch]$Ag)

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

# 4a. Ağ modu: arayüzü derle, backend onu tek porttan sunsun.
if ($Ag) {
    Write-Host "  Arayüz derleniyor (npm run build)..."
    Push-Location $frontend
    npm run build
    $derlendi = $?
    Pop-Location
    if (-not $derlendi) { throw "Arayüz derlenemedi." }

    Start-Process powershell -WorkingDirectory $backend -ArgumentList @(
        "-NoExit", "-Command",
        "`$Host.UI.RawUI.WindowTitle = 'KöprüAçık (ağ)'; & '.\.venv\Scripts\python.exe' -m uvicorn main:app --host 0.0.0.0 --port 8000"
    )
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 1
        try {
            $saglik = Invoke-RestMethod "http://127.0.0.1:8000/api/saglik" -TimeoutSec 2
            if ($saglik.surum -eq "kopruacik-mvp") { break }
        } catch { }
    }
    $ipler = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.PrefixOrigin -ne "WellKnown" } |
        Select-Object -ExpandProperty IPAddress
    Start-Process "http://localhost:8000"

    Write-Host ""
    Write-Host "Hazır (ağ modu)." -ForegroundColor Green
    Write-Host "  Bu bilgisayar: http://localhost:8000"
    foreach ($ip in $ipler) {
        Write-Host "  Telefonlardan şu adresi açın: http://$($ip):8000" -ForegroundColor Yellow
    }
    Write-Host "  Telefon açamıyorsa: Windows Güvenlik Duvarı Python'a 'Özel ağ' izni sormuş olabilir; izin verin."
    Write-Host "  Telefon ve bilgisayar aynı Wi-Fi'de olmalı. Okul ağı cihazları birbirinden ayırıyorsa telefondan hotspot açın."
    Write-Host "  Arayüz üzerinde çalışırken canlı yenileme isterseniz: frontend klasöründe 'npm run dev -- --host'."
    Write-Host "Kapatmak için açılan pencerede Ctrl + C yapıp pencereyi kapat."
    return
}

# 4. Her sunucuyu kendi penceresinde, kendi klasöründe aç.
Start-Process powershell -WorkingDirectory $backend -ArgumentList @(
    "-NoExit", "-Command",
    "`$Host.UI.RawUI.WindowTitle = 'KöprüAçık backend'; & '.\.venv\Scripts\python.exe' -m uvicorn main:app --reload"
)
Start-Process powershell -WorkingDirectory $frontend -ArgumentList @(
    "-NoExit", "-Command",
    "`$Host.UI.RawUI.WindowTitle = 'KöprüAçık frontend'; npm run dev"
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
Write-Host "  Telefonlar: .\baslat.ps1 -Ag ile başlatın (tek adres, aynı Wi-Fi)"
Write-Host "  API belgesi: http://localhost:8000/docs"
Write-Host "Kapatmak için iki pencerede de Ctrl + C yapıp pencereyi kapat."
