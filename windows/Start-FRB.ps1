$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "FRB Windows 11 USB Bridge" -ForegroundColor Cyan
Write-Host "-------------------------" -ForegroundColor Cyan

$python = Get-Command py -ErrorAction SilentlyContinue
if (-not $python) { $python = Get-Command python -ErrorAction SilentlyContinue }
if (-not $python) {
    Write-Host "Python 3 is required. Install it from https://www.python.org/downloads/windows/" -ForegroundColor Red
    exit 1
}

$adb = Get-Command adb -ErrorAction SilentlyContinue
if (-not $adb) {
    Write-Host "Android Platform-Tools (adb) was not found in PATH." -ForegroundColor Yellow
    Write-Host "Download Google's official Platform-Tools, extract the folder, add it to PATH, then reopen PowerShell:"
    Write-Host "https://developer.android.com/tools/releases/platform-tools"
    exit 1
}

$root = Split-Path -Parent $PSScriptRoot
$requirements = Join-Path $root "bridge\requirements.txt"
$agent = Join-Path $root "bridge\agent.py"

& $python.Source -m pip install -r $requirements
if ($LASTEXITCODE -ne 0) { throw "Could not install FRB bridge dependencies." }

Write-Host ""
Write-Host "ADB version:" -ForegroundColor Green
adb version
Write-Host ""
Write-Host "Connect an Android phone with a data-capable USB cable." -ForegroundColor Cyan
Write-Host "On the phone, enable USB debugging only if you understand and authorize ADB access."
Write-Host "Approve the computer's RSA prompt on the phone. Never approve an unknown computer."
Write-Host "FRB will only inspect devices that ADB reports; it will not erase data."
Write-Host ""
& $python.Source $agent
