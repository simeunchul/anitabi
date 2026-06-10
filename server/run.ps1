# 백엔드 실행. 폰(Expo Go)이 같은 와이파이/Tailscale에서 접속하도록 0.0.0.0 바인딩.
# .env 파일이 있으면 읽어 환경변수로 로드 (GEMINI_API_KEY 등).

if (Test-Path "$PSScriptRoot/.env") {
  Get-Content "$PSScriptRoot/.env" | ForEach-Object {
    if ($_ -match '^\s*([^#=]+)=(.+)$') {
      [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), 'Process')
    }
  }
}

if ($env:GEMINI_API_KEY) {
  $m = if ($env:GEMINI_MODEL) { $env:GEMINI_MODEL } else { "gemini-2.0-flash" }
  Write-Host "번역 엔진: Gemini ($m)"
} elseif ($env:OLLAMA_MODEL) {
  Write-Host "번역 엔진: 로컬 Ollama ($env:OLLAMA_MODEL)"
} else {
  Write-Host "번역 엔진: 무료 Google 번역 (LLM 쓰려면 .env에 GEMINI_API_KEY 또는 OLLAMA_MODEL 설정)"
}

.\.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000
