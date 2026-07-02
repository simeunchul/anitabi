"""
아니타비 로컬 분석 백엔드 (무료, 본인 PC에서 실행).

  - POST /analyze-text  : 붙여넣은 일본어 텍스트 → 형태소 분석(읽기·뜻)
  - POST /analyze-url   : 유튜브 링크 → 자막(yt-dlp) 없으면 음성인식(Whisper) → 분석 (타임스탬프 포함)
  - POST /analyze-file  : PC의 동영상 파일 → 내장 자막(ffmpeg) 없으면 음성인식 → 분석 (타임스탬프 포함)

비용 0: 전부 오픈소스 + 본인 PC 연산. 한국어 뜻은 무료 번역(deep-translator).
실행:  python -m uvicorn main:app --host 0.0.0.0 --port 8000
"""

from __future__ import annotations

import glob
import json
import os
import re
import subprocess
import tempfile

import fugashi
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# 임시파일을 D드라이브(프로젝트 폴더)에 고정 — C드라이브는 사용자가 따로 씀
_TMPDIR = os.environ.get("ANITABI_TMP") or os.path.join(os.path.dirname(__file__), ".tmp")
try:
    os.makedirs(_TMPDIR, exist_ok=True)
    tempfile.tempdir = _TMPDIR
    os.environ["TMP"] = _TMPDIR
    os.environ["TEMP"] = _TMPDIR
    os.environ["TMPDIR"] = _TMPDIR
except Exception:
    pass

app = FastAPI(title="anitabi-analyzer")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)

tagger = fugashi.Tagger()
CONTENT_POS = {"名詞", "動詞", "形容詞", "副詞", "形状詞"}
VIDEOS_DIR = os.path.join(os.path.dirname(__file__), "videos")

# ── 한국어 번역(캐시) ──
CACHE_FILE = os.path.join(os.path.dirname(__file__), ".trans_cache.json")


def _load_cache() -> dict:
    try:
        with open(CACHE_FILE, encoding="utf-8") as fp:
            return json.load(fp)
    except Exception:
        return {}


def _save_cache(cache: dict) -> None:
    try:
        with open(CACHE_FILE, "w", encoding="utf-8") as fp:
            json.dump(cache, fp, ensure_ascii=False)
    except Exception:
        pass


_trans_cache = _load_cache()


def translate_ko(words: list[str]) -> dict[str, str]:
    todo = [w for w in words if w and w not in _trans_cache]
    if todo:
        try:
            from deep_translator import GoogleTranslator

            tr = GoogleTranslator(source="ja", target="ko")
            try:
                for w, r in zip(todo, tr.translate_batch(todo)):
                    _trans_cache[w] = (r or "").strip()
            except Exception:
                for w in todo:
                    try:
                        _trans_cache[w] = (tr.translate(w) or "").strip()
                    except Exception:
                        _trans_cache[w] = ""
            _save_cache(_trans_cache)
        except Exception:
            for w in todo:
                _trans_cache.setdefault(w, "")
    return {w: _trans_cache.get(w, "") for w in words}


# ── LLM 번역(문맥/동음이의 보정): Gemini 무료 API 또는 로컬 Ollama ──
GEMINI_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.1-flash-lite")  # 무료 하루 500회(2.5-flash는 20회)
OLLAMA_MODEL = os.environ.get("OLLAMA_MODEL", "")
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")


def llm_active() -> str:
    if GEMINI_KEY:
        return f"gemini:{GEMINI_MODEL}"
    if OLLAMA_MODEL:
        return f"ollama:{OLLAMA_MODEL}"
    return ""


def _llm_prompt(sentences: list[str], lemmas: list[str], context: str = "") -> str:
    numbered = "\n".join(f"{i + 1}. {s}" for i, s in enumerate(sentences))
    ctx = f"[작품/등장인물·고유명사 참고]\n{context.strip()}\n\n" if context.strip() else ""
    return (
        "너는 일본어→한국어 학습 도우미야. 아래는 일본 애니메이션의 자막 문장들과 단어 목록이야.\n"
        "자동 자막이라 동음이의·고유명사 오표기가 있을 수 있어. 앞뒤 문맥과 아래 참고를 활용해 의도를 파악해 자연스러운 한국어로 번역해.\n"
        "구어체·반말·슬랭도 자연스럽게. 고유명사(인명·애칭·동물이름)는 적절히 음역. 반드시 JSON만 출력.\n"
        '형식: {"sentences": ["문장1 번역", "문장2 번역", ...], "words": {"표제어": "한국어뜻", ...}}\n'
        "sentences는 입력 문장과 같은 개수·같은 순서로.\n\n"
        f"{ctx}[문장]\n{numbered}\n\n[단어]\n{', '.join(lemmas)}"
    )


def _parse_llm_json(text: str):
    m = re.search(r"\{.*\}", text.strip(), re.DOTALL)
    data = json.loads(m.group(0) if m else text)
    return data.get("sentences", []) or [], data.get("words", {}) or {}


def _gemini(sentences, lemmas, context="", api_key=None):
    import urllib.request

    key = api_key or GEMINI_KEY
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={key}"
    body = json.dumps(
        {
            "contents": [{"parts": [{"text": _llm_prompt(sentences, lemmas, context)}]}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
        }
    ).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as r:
        resp = json.load(r)
    text = resp["candidates"][0]["content"]["parts"][0]["text"]
    return _parse_llm_json(text)


def _ollama(sentences, lemmas, context=""):
    import urllib.request

    body = json.dumps(
        {
            "model": OLLAMA_MODEL,
            "prompt": _llm_prompt(sentences, lemmas, context),
            "stream": False,
            "format": "json",
            "options": {"temperature": 0.3},
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        f"{OLLAMA_URL}/api/generate", data=body, headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=180) as r:
        resp = json.load(r)
    return _parse_llm_json(resp.get("response", ""))


def llm_translate(sentences: list[str], lemmas: list[str], context: str = "", api_key=None):
    """LLM으로 문장 번역 + 단어 뜻. (Gemini 우선 → Ollama → 둘 다 없으면 None)"""
    key = api_key or GEMINI_KEY
    try:
        if key:
            return _gemini(sentences, lemmas, context, api_key=key)
        if OLLAMA_MODEL:
            return _ollama(sentences, lemmas, context)
    except Exception:
        return None
    return None


# ── 장면 상황 캡션 (상황 이해 학습 = situated learning의 핵심) ──
def _scene_prompt(lines: list[str], context: str = "") -> str:
    numbered = "\n".join(f"{i + 1}. {s}" for i, s in enumerate(lines))
    ctx = f"[작품·등장인물·고유명사 참고]\n{context.strip()}\n\n" if context.strip() else ""
    return (
        "너는 일본어 학습 도우미야. 아래는 일본 애니메이션 '한 장면'의 연속된 대사야.\n"
        "학습자가 상황을 이해하며 외우도록: (1) 이 장면이 어떤 상황인지 한국어 한 문장으로, "
        "(2) 각 대사의 화자와 말투를 추정해줘.\n"
        "- situation: 누가·어디서·무엇을·어떤 감정인지 자연스러운 한국어 한 문장. 대사에 드러난 것만, 억지 추측 금지.\n"
        "- 각 줄: speaker(화자. 이름 모르면 '소년'·'여자' 같은 역할), tone(말투 1~2개: 반말/존댓말/거친말/긴장/장난/딱딱 등), ko(자연스러운 한국어 번역).\n"
        "반드시 JSON만 출력.\n"
        '형식: {"situation":"...", "lines":[{"speaker":"..","tone":"..","ko":".."}, ...]}\n'
        "lines는 입력 대사와 같은 개수·같은 순서로.\n\n"
        f"{ctx}[대사]\n{numbered}"
    )


def _llm_json(prompt: str, api_key=None):
    """활성 LLM(Gemini→Ollama)에 prompt를 보내 JSON dict를 받는다. 없거나 실패하면 None."""
    import urllib.request

    key = api_key or GEMINI_KEY
    try:
        if key:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={key}"
            body = json.dumps({
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
            }).encode("utf-8")
            req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=90) as r:
                txt = json.load(r)["candidates"][0]["content"]["parts"][0]["text"]
        elif OLLAMA_MODEL:
            body = json.dumps({
                "model": OLLAMA_MODEL, "prompt": prompt, "stream": False,
                "format": "json", "options": {"temperature": 0.3},
            }).encode("utf-8")
            req = urllib.request.Request(
                f"{OLLAMA_URL}/api/generate", data=body, headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=180) as r:
                txt = json.load(r).get("response", "")
        else:
            return None
        m = re.search(r"\{.*\}", txt, re.DOTALL)
        return json.loads(m.group(0) if m else txt)
    except Exception:
        return None


def scene_situation(lines: list[str], context: str = "") -> dict:
    """장면 대사들 → {situation, lines:[{speaker,tone}]}. LLM 없으면 빈 값으로 안전 폴백."""
    n = len(lines)
    if not n:
        return {"situation": "", "lines": []}
    data = _llm_json(_scene_prompt(lines, context)) if llm_active() else None
    src = (data or {}).get("lines", []) or []
    out_lines = []
    for i in range(n):
        d = src[i] if i < len(src) else {}
        out_lines.append({
            "speaker": (d.get("speaker") or "").strip(),
            "tone": (d.get("tone") or "").strip(),
            "ko": (d.get("ko") or "").strip(),
        })
    return {"situation": ((data or {}).get("situation") or "").strip(), "lines": out_lines}


# ── 정확 모드: Gemini 오디오 받아쓰기 (YouTube 자동자막이 빠뜨린 고유명사·동음이의까지) ──
_AUDIO_MIME = {
    ".m4a": "audio/mp4", ".mp4": "audio/mp4", ".mp3": "audio/mp3",
    ".wav": "audio/wav", ".ogg": "audio/ogg", ".webm": "audio/webm", ".aac": "audio/aac",
}


def _ffmpeg_path() -> str:
    p = os.environ.get("FFMPEG_BIN")
    if p and os.path.exists(p):
        return p
    local = os.path.join(os.path.dirname(__file__), "ffmpeg.exe")
    if os.path.exists(local):
        return local
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


FFMPEG = _ffmpeg_path()


def get_duration(url: str) -> float | None:
    try:
        r = subprocess.run(
            ["python", "-m", "yt_dlp", "--print", "%(duration)s", "--skip-download", "--no-warnings", url],
            capture_output=True, text=True, timeout=60,
        )
        for line in reversed(r.stdout.strip().splitlines()):
            try:
                return float(line.strip())
            except Exception:
                continue
    except Exception:
        pass
    return None


def download_audio(url: str, wd: str) -> str | None:
    """yt-dlp로 오디오만 받기 (원본 컨테이너 그대로)."""
    cmd = ["python", "-m", "yt_dlp", "-f", "bestaudio[ext=m4a]/bestaudio",
           "-o", os.path.join(wd, "a.%(ext)s"), url]
    try:
        subprocess.run(cmd, cwd=wd, capture_output=True, timeout=300)
    except Exception:
        return None
    files = glob.glob(os.path.join(wd, "a.*"))
    return files[0] if files else None


def download_section_audio(url: str, start: float, end: float, wd: str) -> str | None:
    """지정 구간(start~end초)의 오디오만 받기 (ffmpeg로 잘라냄)."""
    cmd = ["python", "-m", "yt_dlp", "--download-sections", f"*{start}-{end}",
           "-f", "bestaudio[ext=m4a]/bestaudio", "--ffmpeg-location", FFMPEG,
           "-o", os.path.join(wd, "seg.%(ext)s"), url]
    try:
        subprocess.run(cmd, cwd=wd, capture_output=True, timeout=300)
    except Exception:
        return None
    files = glob.glob(os.path.join(wd, "seg.*"))
    return files[0] if files else None


def gemini_transcribe_audio(path: str, context: str = "") -> list[tuple[float | None, str]]:
    """Gemini 멀티모달로 일본어 오디오를 문장+시작초로 받아쓴다."""
    import base64
    import urllib.request

    data = open(path, "rb").read()
    mime = _AUDIO_MIME.get(os.path.splitext(path)[1].lower(), "audio/mp4")
    ctx = f"참고(작품·등장인물·고유명사): {context.strip()}\n" if context.strip() else ""
    prompt = (
        ctx
        + "이 일본어 오디오를 문장 단위로 정확히 받아써줘. "
        "대사뿐 아니라 **마음속 독백·내레이션**도 포함해. "
        "배경 음악/노래가 대사와 겹치면 대사·독백을 우선하고, 노래 가사는 생략하거나 정 필요하면 jp 앞에 '♪ '를 붙여 구분해. "
        "소리가 겹쳐 불분명하면 들리는 만큼만 적고, 추측으로 지어내지 마. "
        "등장인물 애칭·동물 이름 같은 고유명사와 동음이의는 문맥으로 정확히. "
        "각 문장의 시작 시각을 초 단위 숫자로 추정해서. 반드시 JSON만: "
        '{"lines":[{"start": 시작초(숫자), "jp":"일본어 문장"}, ...]}'
    )
    body = json.dumps(
        {
            "contents": [{"parts": [
                {"inline_data": {"mime_type": mime, "data": base64.b64encode(data).decode()}},
                {"text": prompt},
            ]}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
        }
    ).encode("utf-8")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_KEY}"
    with urllib.request.urlopen(
        urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}),
        timeout=180,
    ) as r:
        resp = json.load(r)
    txt = resp["candidates"][0]["content"]["parts"][0]["text"]
    m = re.search(r"\{.*\}", txt, re.DOTALL)
    parsed = json.loads(m.group(0) if m else txt)
    out: list[tuple[float | None, str]] = []
    for ln in parsed.get("lines", []):
        try:
            st = float(ln.get("start"))
        except Exception:
            st = None
        if ln.get("jp"):
            out.append((st, ln["jp"].strip()))
    return out


def gemini_audio_lesson(path: str, context: str = "", api_key=None):
    """오디오 → (받아쓰기 + 한국어 번역 + 단어뜻)을 한 번의 Gemini 호출로 (속도↑)."""
    import base64
    import time
    import urllib.error
    import urllib.request

    data = open(path, "rb").read()
    mime = _AUDIO_MIME.get(os.path.splitext(path)[1].lower(), "audio/mp4")
    ctx = f"참고(작품·등장인물·고유명사): {context.strip()}\n" if context.strip() else ""
    prompt = (
        ctx
        + "이 일본어 오디오를 문장 단위로 받아써서 한국어로도 번역해줘.\n"
        "- 대사뿐 아니라 마음속 독백·내레이션도 포함. 배경 노래가 겹치면 대사·독백 우선(노래 가사는 생략하거나 jp 앞에 '♪ ').\n"
        "- 소리가 겹쳐 불분명하면 들리는 만큼만, 지어내지 마.\n"
        "- 고유명사·동음이의는 문맥으로 정확히. 한국어는 자연스러운 구어체로.\n"
        "각 문장: start(시작 초 숫자), jp(일본어), ko(한국어 번역). 그리고 주요 단어의 한국어 뜻 맵(words).\n"
        '반드시 JSON만: {"lines":[{"start":숫자,"jp":"..","ko":".."}], "words":{"표제어":"한국어뜻"}}'
    )
    body = json.dumps(
        {
            "contents": [{"parts": [
                {"inline_data": {"mime_type": mime, "data": base64.b64encode(data).decode()}},
                {"text": prompt},
            ]}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
        }
    ).encode("utf-8")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={api_key or GEMINI_KEY}"
    req_obj = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    resp = None
    for attempt in range(2):
        try:
            with urllib.request.urlopen(req_obj, timeout=180) as r:
                resp = json.load(r)
            break
        except urllib.error.HTTPError as he:
            # 429(분당 한도)인데 곧 풀리면(≤10초) 한 번 자동 재시도, 길면 그대로 올려 폴백
            if he.code == 429 and attempt == 0:
                detail = he.read().decode("utf-8", "ignore")
                mm = re.search(r"retry in ([\d.]+)s", detail)
                wait = float(mm.group(1)) if mm else 0.0
                if 0 < wait <= 10:
                    time.sleep(wait + 1)
                    continue
            raise
    txt = resp["candidates"][0]["content"]["parts"][0]["text"]
    m = re.search(r"\{.*\}", txt, re.DOTALL)
    parsed = json.loads(m.group(0) if m else txt)
    return parsed.get("lines", []) or [], parsed.get("words", {}) or {}


def make_lines_from_audio(audio_lines: list[dict], words: dict) -> list[dict]:
    """gemini_audio_lesson 결과 → 앱 lines (형태소 분석은 fugashi, 번역·뜻은 Gemini)."""
    lines = []
    for d in audio_lines:
        jp = (d.get("jp") or "").strip()
        if not jp:
            continue
        try:
            st = float(d.get("start"))
        except Exception:
            st = None
        lines.append(
            {"start": st, "text": jp, "tokens": tokenize_line(jp), "translation": (d.get("ko") or "").strip()}
        )
    word_ko = dict(words)
    # Gemini 뜻 맵을 표제어/표면형으로 매칭, 없는 것만 Google 보충
    need = sorted({
        t["lemma"]
        for ln in lines
        for t in ln["tokens"]
        if t["content"] and not (word_ko.get(t["lemma"]) or word_ko.get(t["surface"]))
    })
    if need:
        word_ko.update(translate_ko(need))
    for ln in lines:
        for t in ln["tokens"]:
            t["meaning"] = (word_ko.get(t["lemma"]) or word_ko.get(t["surface"]) or "") if t["content"] else ""
    return lines


# ── 형태소 분석 ──
def kata_to_hira(s: str) -> str:
    return "".join(chr(ord(c) - 0x60) if 0x30A1 <= ord(c) <= 0x30F6 else c for c in s)


def tokenize_line(text: str) -> list[dict]:
    tokens = []
    for w in tagger(text):
        f = w.feature
        pos = f.pos1 or ""
        kana = getattr(f, "kana", None) or ""
        reading = kata_to_hira(kana) if kana else ""
        lemma = (getattr(f, "lemma", None) or w.surface).split("-")[0]
        tokens.append(
            {
                "surface": w.surface,
                "reading": reading,
                "lemma": lemma,
                "pos": pos,
                "content": pos in CONTENT_POS and reading != "",
            }
        )
    return tokens


def split_sentences(text: str) -> list[str]:
    text = re.sub(r"([。！？!?])", r"\1\n", text)
    return [ln.strip() for ln in re.split(r"[\n\r]+", text) if ln.strip()]


_SENT_END_PUNCT = "。！？.!?｡"


def is_sentence_end(text: str) -> bool:
    """문장(종지)으로 끝났는지 — 종조사/종지형/명령형/구점으로 판단(UniDic 활용형)."""
    toks = list(tagger(text))
    i = len(toks) - 1
    while i >= 0 and (toks[i].feature.pos1 or "") == "補助記号":
        if toks[i].surface in _SENT_END_PUNCT:
            return True
        i -= 1
    if i < 0:
        return False
    f = toks[i].feature
    p1 = f.pos1 or ""
    p2 = getattr(f, "pos2", "") or ""
    cform = getattr(f, "cForm", "") or ""
    if p1 == "助詞" and p2 == "終助詞":
        return True
    if p1 in ("動詞", "形容詞", "助動詞") and ("終止形" in cform or "命令形" in cform):
        return True
    return False


def merge_to_sentences(
    timed: list[tuple[float | None, str]],
) -> list[tuple[float | None, str]]:
    """자동자막/음성인식의 조각들을 문장 단위로 합친다(문맥 번역 품질 ↑). 시작 시각은 첫 조각 기준."""
    out: list[tuple[float | None, str]] = []
    buf = ""
    start: float | None = None
    for st, tx in timed:
        if not buf:
            start = st
        buf += tx
        if is_sentence_end(buf) or len(buf) >= 70:
            out.append((start, buf))
            buf = ""
    if buf:
        out.append((start, buf))
    return out


# ── 자막 파싱(타임스탬프 포함) ──
def ts_to_sec(ts: str) -> float:
    ts = ts.replace(",", ".").strip().split(" ")[0]
    parts = [float(p) for p in ts.split(":")]
    while len(parts) < 3:
        parts.insert(0, 0.0)
    h, m, s = parts[-3], parts[-2], parts[-1]
    return h * 3600 + m * 60 + s


_INLINE_TS = re.compile(r"<\d{2}:\d{2}:\d{2}")


def _strip_tags(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s)
    return re.sub(r"\s+", " ", s).strip()


def parse_vtt(path: str) -> list[tuple[float | None, str]]:
    """
    vtt/자막 → [(시작초, 문장)].
    YouTube 자동자막은 '롤링' 포맷(이전 줄 carry-over + 인라인 타임스탬프 태그가 붙은 새 줄)이라
    중복이 심함 → 자동자막이면 '태그가 붙은 새 내용 줄'만 추출해 중복 제거.
    수동 자막이면 평문을 그대로 사용.
    """
    cues: list[tuple[float | None, list[str]]] = []
    cur_start: float | None = None
    buf: list[str] = []

    def push():
        nonlocal buf
        if buf:
            cues.append((cur_start, buf))
        buf = []

    with open(path, encoding="utf-8", errors="ignore") as fp:
        for raw in fp:
            line = raw.rstrip("\n")
            if line.startswith(("WEBVTT", "Kind:", "Language:")):
                continue
            if "-->" in line:
                push()
                try:
                    cur_start = ts_to_sec(line.split("-->")[0])
                except Exception:
                    cur_start = None
                continue
            if re.match(r"^\d+$", line.strip()):
                continue
            if line.strip():
                buf.append(line)
        push()

    is_auto = any(_INLINE_TS.search(ln) for _, lns in cues for ln in lns)
    out: list[tuple[float | None, str]] = []
    last = None
    for start, lns in cues:
        if is_auto:
            tagged = [ln for ln in lns if _INLINE_TS.search(ln)]
            if not tagged:
                continue  # carry-over/finalized 줄은 버림
            text = _strip_tags(" ".join(tagged))
        else:
            text = _strip_tags(" ".join(lns))
        if text and text != last:
            out.append((start, text))
            last = text
    return out


# ── 유튜브 ──
def fetch_subtitles(url: str, wd: str, auto: bool = False) -> list[tuple[float | None, str]] | None:
    # auto=False: 사람이 만든 수동 자막만(가장 정확). auto=True: 유튜브 자동자막(저품질, 폴백용).
    out_tmpl = os.path.join(wd, "%(id)s.%(ext)s")
    sub_flag = "--write-auto-subs" if auto else "--write-subs"
    cmd = ["python", "-m", "yt_dlp", "--skip-download", sub_flag,
           "--sub-langs", "ja.*,ja", "--sub-format", "vtt", "-o", out_tmpl, url]
    try:
        subprocess.run(cmd, cwd=wd, capture_output=True, timeout=120)
    except Exception:
        return None
    # 원본(ja-orig)을 번역본(ja)보다 우선
    vtts = glob.glob(os.path.join(wd, "*ja-orig*.vtt")) or glob.glob(os.path.join(wd, "*ja*.vtt"))
    if not vtts:
        return None
    timed = parse_vtt(vtts[0])
    return timed or None


def transcribe_timed(wav: str) -> list[tuple[float | None, str]]:
    from faster_whisper import WhisperModel

    model = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="auto", compute_type="int8")
    segments, _ = model.transcribe(wav, language="ja", vad_filter=True)
    return [(float(seg.start), seg.text.strip()) for seg in segments if seg.text.strip()]


def transcribe_url(url: str, wd: str) -> list[tuple[float | None, str]]:
    cmd = ["python", "-m", "yt_dlp", "-x", "--audio-format", "wav",
           "-o", os.path.join(wd, "audio.%(ext)s"), url]
    subprocess.run(cmd, cwd=wd, capture_output=True, timeout=600)
    wavs = glob.glob(os.path.join(wd, "audio*.wav"))
    if not wavs:
        raise RuntimeError("음성 추출 실패 (ffmpeg 확인)")
    return transcribe_timed(wavs[0])


# ── 로컬 파일 (ffmpeg) ──
def resolve_file(path: str) -> str | None:
    if os.path.isabs(path) and os.path.exists(path):
        return path
    cand = os.path.join(VIDEOS_DIR, path)
    return cand if os.path.exists(cand) else None


def extract_embedded_subs(path: str, wd: str) -> list[tuple[float | None, str]] | None:
    vtt = os.path.join(wd, "embed.vtt")
    try:
        subprocess.run([FFMPEG, "-y", "-i", path, "-map", "0:s:0", "-f", "webvtt", vtt],
                       capture_output=True, timeout=180)
    except Exception:
        return None
    if os.path.exists(vtt) and os.path.getsize(vtt) > 0:
        timed = parse_vtt(vtt)
        return timed or None
    return None


def transcribe_file(path: str, wd: str) -> list[tuple[float | None, str]]:
    wav = os.path.join(wd, "audio.wav")
    subprocess.run([FFMPEG, "-y", "-i", path, "-ac", "1", "-ar", "16000", wav],
                   capture_output=True, timeout=600)
    if not os.path.exists(wav):
        raise RuntimeError("ffmpeg 음성 추출 실패")
    return transcribe_timed(wav)


# ── 레슨 구성 ──
def make_lines(timed: list[tuple[float | None, str]], context: str = "", use_llm: bool = True, api_key=None) -> list[dict]:
    # use_llm=False면 Gemini 안 쓰고 Google 번역만. api_key 주면 사용자 키로 Gemini 호출.
    lines = [{"start": st, "text": tx, "tokens": tokenize_line(tx)} for st, tx in timed]
    lemmas = sorted({t["lemma"] for ln in lines for t in ln["tokens"] if t["content"]})
    sentences = [ln["text"] for ln in lines]

    word_ko: dict[str, str] = {}
    used_llm_sents = False
    llm = llm_translate(sentences, lemmas, context, api_key=api_key) if (use_llm and (api_key or llm_active())) else None
    if llm:
        sents, word_ko = llm[0], dict(llm[1])
        if len(sents) == len(lines):  # 개수 일치할 때만 사용
            for i, ln in enumerate(lines):
                ln["translation"] = sents[i]
            used_llm_sents = True

    if not used_llm_sents:  # LLM 미사용/실패 → 구글 번역 폴백
        sent_map = translate_ko(sentences)
        for ln in lines:
            ln["translation"] = sent_map.get(ln["text"], "")

    # 단어 뜻 채우기(LLM이 빠뜨린 건 구글로 보충)
    missing = [w for w in lemmas if not word_ko.get(w)]
    if missing:
        word_ko.update(translate_ko(missing))
    for ln in lines:
        for t in ln["tokens"]:
            t["meaning"] = word_ko.get(t["lemma"], "") if t["content"] else ""
    return lines


# ── 요청/엔드포인트 ──
class TextReq(BaseModel):
    text: str
    context: str = ""


class UrlReq(BaseModel):
    url: str
    accurate: bool = False  # True면 Gemini 음성인식(정확, 고유명사·동음이의 잡음)
    context: str = ""  # 작품·등장인물·고유명사 힌트
    gemini_key: str | None = None  # 사용자 키 (각자 본인 키 — 없으면 서버 .env)
    start: float | None = None  # 구간 분석 시작 초
    end: float | None = None  # 구간 분석 끝 초


class FileReq(BaseModel):
    path: str
    context: str = ""


@app.get("/health")
def health():
    return {"ok": True, "tokenizer": "fugashi+unidic-lite", "translator": llm_active() or "google-translate"}


@app.post("/analyze-text")
def analyze_text(req: TextReq):
    timed = [(None, ln) for ln in split_sentences(req.text)]
    return {"source": "text", "lines": make_lines(timed, req.context)}


_SUB_CACHE: dict[str, list] = {}  # url → 수동자막 timed (구간 스트리밍 시 매번 재다운 방지)
_AUTOSUB_CACHE: dict[str, list] = {}  # url → 자동자막 timed (폴백용)


def _seg_filter(merged, req):
    if req.start is not None or req.end is not None:
        lo = req.start or 0
        hi = req.end if req.end is not None else 10**9
        return [(st, tx) for st, tx in merged if st is None or (lo <= st < hi)]
    return merged


@app.post("/analyze-url")
def analyze_url(req: UrlReq):
    note = ""
    key = (req.gemini_key or "").strip() or GEMINI_KEY or None
    with tempfile.TemporaryDirectory() as wd:
        # 1) 수동 자막(사람이 만든 것) 우선 — 가장 정확
        timed = _SUB_CACHE.get(req.url)
        if timed is None:
            timed = fetch_subtitles(req.url, wd, auto=False)
            if timed:
                _SUB_CACHE[req.url] = timed  # 같은 영상 다음 구간은 재다운 없이 필터만
        if timed:
            merged = _seg_filter(merge_to_sentences(timed), req)
            return {
                "source": "subtitle",
                "lines": make_lines(merged, req.context, use_llm=True, api_key=key),
                "duration": get_duration(req.url) if not req.start else None,
                "note": note,
            }

        # 2) 수동 자막 없음 + 정확 모드 → Gemini 오디오 받아쓰기 (유튜브 자동자막보다 훨씬 정확)
        if req.accurate and key:
            try:
                if req.end and req.end > (req.start or 0):
                    audio = download_section_audio(req.url, req.start or 0, req.end, wd)
                    offset = req.start or 0.0
                else:
                    audio = download_audio(req.url, wd)
                    offset = 0.0
                if audio:
                    audio_lines, gwords = gemini_audio_lesson(audio, req.context, api_key=key)
                    if offset:
                        for d in audio_lines:
                            try:
                                if d.get("start") is not None:
                                    d["start"] = float(d["start"]) + offset
                            except Exception:
                                pass
                    # 연속 중복 대사 제거 (가끔 같은 줄을 반복함)
                    _dd = []
                    for d in audio_lines or []:
                        if _dd and (d.get("jp") or "").strip() == (_dd[-1].get("jp") or "").strip():
                            continue
                        _dd.append(d)
                    audio_lines = _dd
                    if audio_lines:
                        dur = get_duration(req.url) if not req.start else None
                        return {"source": "gemini-audio", "lines": make_lines_from_audio(audio_lines, gwords), "duration": dur, "note": note}
            except Exception as e:  # noqa: BLE001
                msg = str(e)
                if "429" in msg or "quota" in msg.lower() or "RESOURCE_EXHAUSTED" in msg:
                    note = "⚠️ Gemini 무료 한도 초과. 잠시 후 다시 시도하세요."
                else:
                    note = f"AI 받아쓰기 실패: {msg[:80]}"

        # 3) 유튜브 자동자막 (무료 폴백 — 정확 모드 꺼졌거나 Gemini 실패/키 없음)
        timed = _AUTOSUB_CACHE.get(req.url)
        if timed is None:
            timed = fetch_subtitles(req.url, wd, auto=True)
            if timed:
                _AUTOSUB_CACHE[req.url] = timed
        if timed:
            merged = _seg_filter(merge_to_sentences(timed), req)
            return {
                "source": "subtitle",
                "lines": make_lines(merged, req.context, use_llm=True, api_key=key),
                "duration": get_duration(req.url) if not req.start else None,
                "note": note or "유튜브 자동자막이라 부정확할 수 있어요. '정확 모드'를 켜면 AI가 직접 들어 더 정확해져요.",
            }

        # 4) 자막도 Gemini도 없으면 → Whisper(ASR)
        try:
            timed = transcribe_url(req.url, wd)
        except ImportError:
            return {"error": "no_asr", "message": "자막이 없어요. 정확 모드(AI 받아쓰기)를 켜거나 Whisper를 설치하세요.", "note": note}
        except Exception as e:  # noqa: BLE001
            return {"error": "failed", "message": f"분석 실패: {e}", "note": note}
        if not timed:
            return {"error": "empty", "message": "자막도 음성도 분석하지 못했어요. 정확 모드를 켜보세요.", "note": note}
        return {
            "source": "asr",
            "lines": make_lines(_seg_filter(merge_to_sentences(timed), req), req.context, use_llm=True, api_key=key),
            "duration": get_duration(req.url) if not req.start else None,
            "note": note,
        }


@app.post("/analyze-file")
def analyze_file(req: FileReq):
    path = resolve_file(req.path)
    if not path:
        return {"error": "not_found", "message": f"파일을 찾지 못했어요: {req.path} (server/videos/ 에 두거나 절대경로 입력)"}
    with tempfile.TemporaryDirectory() as wd:
        timed = extract_embedded_subs(path, wd)
        source = "subtitle"
        if not timed:
            try:
                timed = transcribe_file(path, wd)
                source = "asr"
            except ImportError:
                return {"error": "no_asr", "message": "내장 자막이 없고 Whisper가 설치되지 않았어요. (ffmpeg + faster-whisper 필요)"}
            except Exception as e:  # noqa: BLE001
                return {"error": "failed", "message": f"파일 분석 실패: {e} (ffmpeg 설치 확인)"}
        if not timed:
            return {"error": "empty", "message": "일본어 텍스트를 얻지 못했어요."}
        return {"source": source, "lines": make_lines(merge_to_sentences(timed), req.context)}


_VIDEO_EXTS = (".mp4", ".mkv", ".avi", ".mov", ".webm", ".m4v", ".ts", ".flv", ".wmv")


@app.get("/list-files")
def list_files():
    """server/videos/ 폴더의 동영상 파일 목록 (앱에서 골라 분석)."""
    files = []
    if os.path.isdir(VIDEOS_DIR):
        for f in sorted(os.listdir(VIDEOS_DIR)):
            p = os.path.join(VIDEOS_DIR, f)
            if f.lower().endswith(_VIDEO_EXTS) and os.path.isfile(p):
                try:
                    files.append({"name": f, "size": os.path.getsize(p)})
                except OSError:
                    files.append({"name": f, "size": 0})
    return {"dir": VIDEOS_DIR, "files": files}


class SceneReq(BaseModel):
    lines: list[str]  # 한 장면의 연속된 일본어 대사
    context: str = ""  # 작품·등장인물·고유명사 힌트


@app.post("/analyze-scene")
def analyze_scene(req: SceneReq):
    """장면 대사 목록 → 상황 한 줄(situation) + 화자/말투 + 형태소·읽기·번역.
    '상황을 이해하며 공부' 학습 카드용. (situation/speaker/tone은 LLM 필요 — Gemini/Ollama)"""
    lines = [ln.strip() for ln in req.lines if ln and ln.strip()]
    if not lines:
        return {"situation": "", "lines": []}
    studied = make_lines([(None, ln) for ln in lines], req.context)  # tokens+읽기+번역+뜻
    info = scene_situation(lines, req.context)  # 상황 + 화자/말투
    for i, ln in enumerate(studied):
        meta = info["lines"][i] if i < len(info["lines"]) else {}
        ln["speaker"] = meta.get("speaker", "")
        ln["tone"] = meta.get("tone", "")
    return {"situation": info["situation"], "lines": studied}


# ── anitabi (애니 성지 장면 스틸) ──
def _http_get_json(url: str, headers: dict | None = None, timeout: int = 40):
    import time
    import urllib.request

    h = {"User-Agent": "Mozilla/5.0 anitabi-app"}
    h.update(headers or {})
    last: Exception | None = None
    for attempt in range(3):  # anitabi.cn·jimaku.cc가 해외라 가끔 느림/실패 → 재시도
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=timeout) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001
            last = e
            if attempt < 2:
                time.sleep(0.6)
    raise last if last else RuntimeError("http_get_json failed")


_ANITABI_CACHE: dict[int, list] = {}  # bgm_id → 장면 (반복 호출 시 재다운 방지)


def anitabi_scenes(bgm_id: int) -> list[dict]:
    """anitabi 포인트 → 장면 리스트 (풀해상도 image + ep + s초 + geo + name). 서버측이라 CORS 무관."""
    if bgm_id in _ANITABI_CACHE:
        return _ANITABI_CACHE[bgm_id]
    data = _http_get_json(f"https://api.anitabi.cn/bangumi/{bgm_id}/points/detail")
    pts = data.get("points") if isinstance(data, dict) else data
    out = []
    for p in pts or []:
        img = p.get("image") or ""
        out.append({
            "id": p.get("id"), "name": p.get("name"), "ep": p.get("ep"),
            "s": p.get("s"), "geo": p.get("geo"),
            "image": img.split("?")[0],  # 풀해상도(plan 제거)
            "thumb": img,                # 썸네일(h160)
        })

    def epkey(x):
        try:
            return (0, int(x["ep"]))
        except Exception:
            return (1, 0)

    result = sorted(out, key=lambda x: (epkey(x), x.get("s") or 0))
    if result:
        _ANITABI_CACHE[bgm_id] = result
    return result


# ── jimaku (일본어 자막) — 환경변수 JIMAKU_API_KEY 필요 (jimaku.cc 계정 무료 발급) ──
JIMAKU_API_KEY = os.environ.get("JIMAKU_API_KEY", "")


def parse_srt(text: str) -> list[tuple[float | None, str]]:
    out: list[tuple[float | None, str]] = []
    text = text.replace("﻿", "")  # BOM 제거 (첫 줄에 번호 새는 것 방지)
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = [ln for ln in block.splitlines() if ln.strip()]
        tl = next((ln for ln in lines if "-->" in ln), None)
        if not tl:
            continue
        try:
            start = ts_to_sec(tl.split("-->")[0])
        except Exception:
            start = None
        body = " ".join(
            ln for ln in lines if "-->" not in ln and not re.match(r"^\d+$", ln.strip())
        )
        body = _strip_tags(body)
        if body:
            out.append((start, body))
    return out


_JIMAKU_CACHE: dict[tuple[int, int], list] = {}  # (anilist_id, 화수) → 자막 timed (매번 재다운/레이트리밋 방지)


def _jimaku_fetch(anilist_id: int, episode: int) -> list[tuple[float | None, str]]:
    import tempfile
    import urllib.request

    H = {"Authorization": JIMAKU_API_KEY, "User-Agent": "anitabi-app/1.0"}

    def jget(path):
        return _http_get_json("https://jimaku.cc/api" + path, H)

    entries = jget(f"/entries/search?anilist_id={anilist_id}")
    if not entries:
        return []
    eid = entries[0]["id"]
    files = jget(f"/entries/{eid}/files?episode={episode}")

    def _subscore(name: str) -> int:
        n = name.lower()
        if not n.endswith((".srt", ".ass", ".vtt")):
            return -100
        s = 2 if n.endswith(".srt") else 0          # srt이 파싱 가장 쉬움
        if ".ja" in n or "ja-jp" in n or "jpn" in n or "[ja" in n:
            s += 3                                   # 일본어
        if "hdtv" in n or "subsplease" in n or "webrip" in n:
            s += 2                                   # TV/WEB 타이밍이 anitabi와 잘 맞음
        if "eng" in n or "english" in n:
            s -= 3
        if "lyrics" in n or "op & ed" in n or "op&ed" in n:
            s -= 5                                   # OP/ED 가사 자막 제외
        return s

    cand = [f for f in files if _subscore(f.get("name", "")) > -100]
    if not cand:
        return []
    target = max(cand, key=lambda f: _subscore(f.get("name", "")))
    raw = urllib.request.urlopen(
        urllib.request.Request(target["url"], headers=H), timeout=60
    ).read()
    name = target["name"].lower()
    if name.endswith(".srt"):
        return parse_srt(raw.decode("utf-8", "ignore"))
    # .ass/.vtt → ffmpeg로 vtt 변환 후 parse_vtt
    with tempfile.TemporaryDirectory() as wd:
        ext = ".ass" if name.endswith(".ass") else ".vtt"
        src = os.path.join(wd, "sub" + ext)
        vtt = os.path.join(wd, "sub_out.vtt")
        open(src, "wb").write(raw)
        if ext == ".vtt":
            return parse_vtt(src)
        subprocess.run([FFMPEG, "-y", "-i", src, vtt], capture_output=True, timeout=60)
        return parse_vtt(vtt) if os.path.exists(vtt) else []


def jimaku_lines(anilist_id: int, episode: int) -> list[tuple[float | None, str]]:
    """jimaku에서 (anilist_id, 화수) 일본어 자막 → [(start초, 문장)]. 키 없으면 [].
    같은 화는 캐시(같은 화의 여러 장면이 재다운 없이 공유). 실패해도 [] 반환(안전)."""
    if not JIMAKU_API_KEY:
        return []
    ck = (anilist_id, episode)
    if ck in _JIMAKU_CACHE:
        return _JIMAKU_CACHE[ck]
    import time

    result: list = []
    for attempt in range(3):  # jimaku.cc가 가끔 빈손/실패 → 재시도
        try:
            result = _jimaku_fetch(anilist_id, episode)
            if result:
                break
        except Exception:
            pass
        if attempt < 2:
            time.sleep(0.7)
    if result:
        _JIMAKU_CACHE[ck] = result  # 성공하면 캐시(같은 화 재사용)
    return result


# ── 파일명 → 작품/화수 식별 → jimaku 자막 (자막 없는 영상도 ffmpeg·업로드 없이) ──
def anilist_search(title: str) -> int | None:
    """AniList GraphQL: 제목 → anilist_id."""
    import urllib.request

    body = json.dumps({
        "query": "query($s:String){Media(search:$s,type:ANIME){id title{romaji}}}",
        "variables": {"s": title},
    }).encode("utf-8")
    try:
        req = urllib.request.Request(
            "https://graphql.anilist.co", data=body,
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) anitabi-app/1.0",  # Cloudflare 1010 회피
            },
        )
        with urllib.request.urlopen(req, timeout=30) as r:
            d = json.load(r)
        return ((d.get("data") or {}).get("Media") or {}).get("id")
    except Exception:
        return None


def identify_anime(filename: str, images=None, api_key=None) -> dict:
    """파일명(+프레임 이미지)로 작품/화수 식별. 이미지 있으면 Gemini 비전(여러 장일수록 정확)."""
    key = api_key or GEMINI_KEY
    hint = f"파일명 힌트: {filename}\n" if (filename or "").strip() else ""
    prompt = (
        "이 동영상이 무슨 애니이고 몇 화인지 추정해줘.\n"
        + hint
        + "프레임 이미지가 있으면 작화·캐릭터로 작품을 판단(파일명은 참고만), 화수는 파일명에서. 모르면 confidence 낮게.\n"
        '반드시 JSON만: {"title_romaji":"공식 로마자/영어 제목","episode":숫자또는null,"confidence":0~1}'
    )
    if images:  # 비전(멀티모달)
        data = {}
        if key:
            import urllib.request

            parts = [{"inline_data": {"mime_type": "image/jpeg", "data": img}} for img in images]
            parts.append({"text": prompt})
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={key}"
                body = json.dumps({
                    "contents": [{"parts": parts}],
                    "generationConfig": {"responseMimeType": "application/json", "temperature": 0.1},
                }).encode("utf-8")
                req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=90) as r:
                    txt = json.load(r)["candidates"][0]["content"]["parts"][0]["text"]
                data = json.loads(re.search(r"\{.*\}", txt, re.DOTALL).group(0))
            except Exception:
                data = {}
    else:
        data = _llm_json(prompt, api_key=api_key) or {}
    try:
        conf = float(data.get("confidence") or 0)
    except Exception:
        conf = 0.0
    return {"title": (data.get("title_romaji") or "").strip(), "episode": data.get("episode"), "confidence": conf}


class FilenameReq(BaseModel):
    filename: str = ""
    images: list[str] = []  # 프레임 base64(JPEG) — 파일명이 무관할 때 비전으로 식별
    gemini_key: str | None = None  # 사용자 키 (없으면 서버 .env)
    anilist_id: int | None = None  # 이미 식별됐으면(다음 구간) 재식별 생략
    episode: int | None = None
    anime: str | None = None
    start: float | None = None
    end: float | None = None
    context: str = ""


@app.post("/analyze-by-filename")
def analyze_by_filename(req: FilenameReq):
    """자막 없는 영상: 파일명(+프레임 비전) → 작품/화수 식별 → jimaku 자막 → 분석 (업로드 없이).
    anilist_id+episode 주면 식별 생략(다음 구간 로딩용)."""
    key = (req.gemini_key or "").strip() or None
    if req.anilist_id and req.episode is not None:
        aid, ep, title = req.anilist_id, int(req.episode), req.anime or ""
    else:
        ident = identify_anime(req.filename, images=req.images or None, api_key=key)
        if not ident["title"] or ident["confidence"] < 0.3:
            return {"error": "unidentified", "message": f"작품을 못 알아냈어요 ({req.filename or '프레임'}).", "ident": ident}
        if ident["episode"] is None:
            return {"error": "no_episode", "message": f"'{ident['title']}'은(는) 알겠는데 몇 화인지 모르겠어요. 파일명에 화수를 넣어주세요.", "ident": ident}
        aid = anilist_search(ident["title"])
        if not aid:
            return {"error": "no_anilist", "message": f"AniList에서 '{ident['title']}'을 못 찾았어요.", "ident": ident}
        ep, title = int(ident["episode"]), ident["title"]
    timed = jimaku_lines(aid, ep)
    if not timed:
        return {"error": "no_subs", "message": f"jimaku에 자막이 없어요 ({title} {ep}화).", "anime": title, "episode": ep, "anilistId": aid}
    full = merge_to_sentences(timed)
    dur = max((st for st, _ in full if st is not None), default=None)
    merged = _seg_filter(full, req)
    return {
        "source": "jimaku",
        "anime": title,
        "episode": ep,
        "anilistId": aid,
        "lines": make_lines(merged, req.context, use_llm=True, api_key=key),
        "duration": dur if not req.start else None,
    }


# ── 장면 카드: anitabi 스틸 + 그 시각의 jimaku 대사 + 상황/형태소 ──
class ScenesReq(BaseModel):
    bgm_id: int


@app.post("/anitabi-scenes")
def anitabi_scenes_ep(req: ScenesReq):
    """anitabi 장면 목록 (스틸+좌표+화수+시각). 자막/키 불필요."""
    try:
        return {"bgmId": req.bgm_id, "scenes": anitabi_scenes(req.bgm_id)}
    except Exception as e:  # noqa: BLE001
        return {"error": "failed", "message": str(e)}


class SceneCardReq(BaseModel):
    bgm_id: int
    anilist_id: int | None = None  # jimaku 대사 매칭용 (없으면 스틸만)
    index: int = 0                 # anitabi 장면 인덱스
    window: float = 20.0           # 장면 시각 ±초 범위의 대사를 모음
    context: str = ""


_SUB_SPEAKER = re.compile(r"^（([^）]{1,10})）\s*(.*)$")


def clean_sub_lines(timed: list[tuple[float | None, str]]) -> list[tuple[float | None, str, str]]:
    """자막 라인 → (start, cc화자, 본문). 효과음·주석만인 줄은 버리고 앞의 （화자）는 분리."""
    out = []
    for st, tx in timed:
        sp = ""
        m = _SUB_SPEAKER.match(tx)
        if m:
            sp, tx = m.group(1), m.group(2)
        tx = re.sub(r"（[^）]*）", "", tx).strip()  # 남은 (주석)/효과음 제거
        if tx:
            out.append((st, sp, tx))
    return out


@app.post("/scene-card")
def scene_card(req: SceneCardReq):
    """한 장면 카드 = anitabi 스틸/위치 + (그 시각의 jimaku 대사 → 상황·읽기·번역·화자).
    anilist_id + JIMAKU_API_KEY 있으면 대사까지, 없으면 스틸/위치만."""
    scenes = anitabi_scenes(req.bgm_id)
    if not scenes:
        return {"error": "no_scenes", "message": "anitabi에 이 작품 장면이 없어요."}
    sc = scenes[req.index % len(scenes)]
    card = {"scene": sc, "situation": "", "lines": [], "dialogueSource": None}

    ep_ok = sc.get("ep") is not None and str(sc["ep"]).isdigit() and sc.get("s") is not None
    if req.anilist_id and JIMAKU_API_KEY and ep_ok:
        timed = jimaku_lines(req.anilist_id, int(sc["ep"]))
        near = [
            (st, cc, tx)
            for st, cc, tx in clean_sub_lines(timed)
            if st is not None and abs(st - sc["s"]) <= req.window
        ]
        if near:
            info = scene_situation([tx for _, _, tx in near], req.context)  # 상황+화자+말투+ko (1콜)
            lines = []
            for i, (st, cc, tx) in enumerate(near):
                m = info["lines"][i] if i < len(info["lines"]) else {}
                lines.append({
                    "start": st,
                    "text": tx,
                    "tokens": tokenize_line(tx),          # 읽기/품사 (fugashi)
                    "speaker": m.get("speaker") or cc,     # LLM 추정 → 없으면 자막 CC 화자
                    "tone": m.get("tone", ""),
                    "translation": m.get("ko", ""),
                })
            card["lines"] = lines
            card["situation"] = info["situation"]
            card["dialogueSource"] = "jimaku"
    elif not JIMAKU_API_KEY:
        card["note"] = "대사는 JIMAKU_API_KEY + anilist_id 필요 (지금은 스틸/위치만)."
    return card
