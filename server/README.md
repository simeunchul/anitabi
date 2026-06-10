# 아니타비 로컬 분석 백엔드 (무료)

본인 PC에서 도는 작은 서버예요. 유튜브 링크를 받아 **일본어 자막을 가져오거나(없으면 음성인식)** → **형태소 분석(읽기·기본형)** 한 결과를 앱에 돌려줍니다. **외부 유료 API 없이 전부 오픈소스 + 본인 PC 연산**이라 비용이 들지 않아요.

## 왜 백엔드가 필요한가
- 폰 앱(Expo Go)에선 음성인식·영상 처리를 못 돌려요. 그래서 PC에서 처리하고 결과만 폰으로 보냅니다.
- PC는 **가정용 IP + 브라우저 로그인 쿠키**를 쓸 수 있어서 유튜브 접근이 클라우드 서버보다 안정적이에요.

## 설치 (Windows)

```powershell
cd server
./setup.ps1          # venv 생성 + 패키지 설치 (fastapi, yt-dlp, fugashi/unidic 등)
```

## 실행

```powershell
./run.ps1            # http://0.0.0.0:8000 에서 실행
```

실행하면 같은 와이파이의 폰에서 `http://<PC_IP>:8000` 으로 접속할 수 있어요.
PC 아이피 확인: `ipconfig` → IPv4 주소 (예: 192.168.0.12). 앱의 "원하는 장면으로 배우기"에서 이 주소를 넣으면 됩니다.

## 엔드포인트
- `GET  /health` → `{ ok: true }`
- `POST /analyze-text { "text": "일본어 문장..." }` → 문장별 토큰(단어·읽기·기본형·한국어뜻). **자막 없이 텍스트만 분석** (음성인식 불필요, 항상 동작)
- `POST /analyze-url  { "url": "유튜브링크" }` → 자막 자동 수집(yt-dlp) → 없으면 음성인식(Whisper) → 토큰 (타임스탬프 포함)
- `POST /analyze-file { "path": "파일경로" }` → **PC의 동영상 파일** 분석. 내장 자막(ffmpeg) → 없으면 음성인식 → 토큰 (타임스탬프 포함)

각 문장에 `start`(시작 초)가 포함돼 앱 슬라이드에서 "그 장면 보기"로 점프할 수 있어요. 한국어 뜻은 무료 번역(deep-translator)으로 자동.

### 로컬 동영상 파일 분석
1. 분석할 동영상을 `server/videos/` 폴더에 넣어요. (또는 전체 경로 사용)
2. 앱의 "원하는 장면으로 배우기"에서 **PC 동영상 파일** 칸에 `파일명.mkv` 입력 → 분석.
- `.mkv` 등에 **일본어 자막이 내장**돼 있으면 빠르게 추출(음성인식 불필요).
- 자막이 없으면 음성인식(Whisper) 사용 → 아래 ffmpeg + Whisper 설치 필요.
- **ffmpeg 필수** (자막 추출·음성 변환 모두 ffmpeg 사용).

## 음성인식(자막 없는 클립)까지 — 선택
자막이 없는 애니 클립은 음성인식이 필요해요. **무료지만 모델 다운로드(수백 MB)와 ffmpeg가 필요**합니다.

```powershell
# 1) ffmpeg 설치 (둘 중 하나)
winget install ffmpeg
#   또는 https://www.gyan.dev/ffmpeg/builds/ 에서 받아 PATH에 추가

# 2) Whisper 설치
.\.venv\Scripts\python.exe -m pip install -r requirements-asr.txt
```

- 모델 크기는 환경변수로: `$env:WHISPER_MODEL="small"` (base/small/medium…). 클수록 정확·느림.
- 애니는 BGM·효과음 때문에 음성인식 정확도가 떨어질 수 있어요(특화 모델로 교체 가능).

## 번역 엔진 (한국어 자막 품질)

기본은 **무료 Google 번역**(deep-translator)이에요. 더 자연스럽고 **문맥/동음이의까지 보정**하려면 LLM을 켜세요. 켜는 법은 `.env` 한 줄이면 끝(`.env.example` 복사).

### (지금 추천) Gemini 무료 API
1. https://aistudio.google.com/app/apikey 에서 **무료 키 발급** (구글 계정)
2. `server/.env.example` → `server/.env` 복사 후 `GEMINI_API_KEY=발급키` 입력
3. `./run.ps1` 재시작 → 콘솔에 "번역 엔진: Gemini" 표시. `/health`의 `translator`로도 확인.

문장 전체를 한 번에 보내 **앞뒤 문맥(attention)으로 번역** → "1日行かなかった"·동음이의·구어체가 훨씬 자연스러워집니다.

### (나중에) 로컬 LLM — Ollama, 완전 오프라인·무료·키 불필요
GPU 여유가 생기면 외부 API 없이 본인 PC에서:
1. https://ollama.com 설치
2. 모델 받기: `ollama pull qwen2.5` (또는 `gemma2`, `llama3.1` 등 — 한일 번역엔 `qwen2.5`/`gemma2` 권장)
3. `server/.env`에 `OLLAMA_MODEL=qwen2.5` (필요시 `OLLAMA_URL=http://localhost:11434`)
4. `./run.ps1` 재시작 → "번역 엔진: 로컬 Ollama" 표시

코드는 이미 Ollama를 지원해서 **env만 바꾸면 전환**돼요. (Gemini 키가 있으면 Gemini 우선, 없고 OLLAMA_MODEL이 있으면 Ollama, 둘 다 없으면 Google.)

## 외부(다른 네트워크)에서 쓰기

같은 와이파이가 아니면 백엔드(:8000)도 외부에서 닿게 터널을 열어야 해요. 무료(Cloudflare, 가입 불필요):

```powershell
# 1회 설치
winget install --id Cloudflare.cloudflared
# 백엔드(run.ps1)를 켠 상태에서, 다른 창에서:
./tunnel.ps1
```

출력된 `https://<랜덤>.trycloudflare.com` 주소를 앱의 **⚙️ 분석 서버**에 넣으면 됩니다. (주소는 실행할 때마다 바뀜)
앱 자체도 외부에서 열려면 프로젝트 루트에서 `npm run tunnel`. ※ PC는 켜져 있어야 합니다.

## 참고 / 주의
- 유튜브에서 자막·오디오를 가져오는 것은 YouTube 약관상 회색지대예요. **개인 학습용**으로만 쓰고 배포하지 마세요.
- 연령제한·로그인 필요한 영상은 쿠키가 필요할 수 있어요: yt-dlp에 `--cookies-from-browser chrome` 등.
