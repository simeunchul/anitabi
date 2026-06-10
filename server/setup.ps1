# 아니타비 로컬 분석 백엔드 설치 (Windows PowerShell)
# 사용법:  cd server ;  ./setup.ps1
$ErrorActionPreference = "Stop"

Write-Host "[1/3] 가상환경(venv) 생성..."
if (-not (Test-Path ".venv")) { python -m venv .venv }

Write-Host "[2/3] 패키지 설치..."
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

Write-Host "[3/3] 완료!"
Write-Host ""
Write-Host "실행:  ./run.ps1   (또는)"
Write-Host "      .\.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000"
Write-Host ""
Write-Host "자막 없는 클립을 음성인식까지 하려면(선택): ffmpeg 설치 후"
Write-Host "      .\.venv\Scripts\python.exe -m pip install -r requirements-asr.txt"
