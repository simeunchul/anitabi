/**
 * 로컬 분석 백엔드(server/) 통신.
 * 백엔드 주소는 사용자가 설정(AsyncStorage). 예: http://192.168.0.12:8000
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'anitabi:backendUrl';
const GKEY = 'anitabi:geminiKey';

export type BackendToken = {
  surface: string;
  reading: string;
  lemma: string;
  pos: string;
  content: boolean;
  /** 한국어 뜻 (백엔드가 번역해서 채움) */
  meaning?: string;
};
export type BackendLine = {
  text: string;
  tokens: BackendToken[];
  start?: number | null;
  /** 문장 전체 한국어 번역 */
  translation?: string;
};
export type BackendResult = {
  source?: string;
  lines?: BackendLine[];
  error?: string;
  message?: string;
  /** 영상 전체 길이(초) — 구간 분석 진행 표시용 */
  duration?: number | null;
  /** 안내 메시지 (예: Gemini 한도 초과로 자막 모드 폴백) */
  note?: string;
  /** 파일명 분석 시: 식별된 작품/화수 */
  anime?: string;
  episode?: number | null;
  anilistId?: number;
  /** 식별 디버그(실패 시) */
  ident?: { title?: string; episode?: number | null; confidence?: number };
};

export async function loadBackendUrl(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function saveBackendUrl(url: string): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, url.trim());
  } catch {
    // ignore
  }
}

/** 사용자 Gemini API 키 (각자 자기 무료 키 사용 → 비용 본인 부담, 한도 본인) */
export async function loadGeminiKey(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(GKEY)) ?? '';
  } catch {
    return '';
  }
}

export async function saveGeminiKey(key: string): Promise<void> {
  try {
    await AsyncStorage.setItem(GKEY, key.trim());
  } catch {
    // ignore
  }
}

function base(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export async function checkHealth(url: string): Promise<boolean> {
  try {
    const r = await fetch(`${base(url)}/health`);
    return r.ok;
  } catch {
    return false;
  }
}

export async function analyzeText(url: string, text: string, context = ''): Promise<BackendResult> {
  const r = await fetch(`${base(url)}/analyze-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, context }),
  });
  return (await r.json()) as BackendResult;
}

export async function analyzeUrl(
  url: string,
  videoUrl: string,
  opts: { accurate?: boolean; context?: string; start?: number; end?: number; geminiKey?: string } = {}
): Promise<BackendResult> {
  const r = await fetch(`${base(url)}/analyze-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: videoUrl,
      accurate: opts.accurate ?? false,
      context: opts.context ?? '',
      gemini_key: opts.geminiKey ?? null,
      start: opts.start ?? null,
      end: opts.end ?? null,
    }),
  });
  return (await r.json()) as BackendResult;
}

/** 자막 없는 영상: 파일명 → 작품/화수 식별 → jimaku 자막 → 분석 (오디오 추출·업로드 없이) */
export async function analyzeByFilename(
  url: string,
  filename: string,
  opts: {
    geminiKey?: string;
    context?: string;
    start?: number;
    end?: number;
    images?: string[]; // 프레임 base64 (비전 식별)
    anilistId?: number; // 이미 식별됐으면(다음 구간) 재식별 생략
    episode?: number | null;
    anime?: string;
  } = {}
): Promise<BackendResult> {
  const r = await fetch(`${base(url)}/analyze-by-filename`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename,
      images: opts.images ?? [],
      gemini_key: opts.geminiKey ?? null,
      anilist_id: opts.anilistId ?? null,
      episode: opts.episode ?? null,
      anime: opts.anime ?? null,
      context: opts.context ?? '',
      start: opts.start ?? null,
      end: opts.end ?? null,
    }),
  });
  return (await r.json()) as BackendResult;
}

export type VideoFile = { name: string; size: number };
export type ListFilesResult = { dir?: string; files?: VideoFile[]; error?: string };

/** server/videos/ 폴더의 동영상 파일 목록 */
export async function listFiles(url: string): Promise<ListFilesResult> {
  try {
    const r = await fetch(`${base(url)}/list-files`);
    return (await r.json()) as ListFilesResult;
  } catch {
    return { error: 'failed' };
  }
}

export async function analyzeFile(url: string, path: string, context = ''): Promise<BackendResult> {
  const r = await fetch(`${base(url)}/analyze-file`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path, context }),
  });
  return (await r.json()) as BackendResult;
}

// ── 장면 카드 (anitabi 스틸 + jimaku 대사 + 상황/형태소) ──
export type AnitabiScene = {
  id?: string;
  name?: string;
  ep?: number | string | null;
  s?: number | null;
  geo?: number[] | null;
  image: string;
  thumb: string;
};
export type SceneCardLine = {
  start?: number | null;
  text: string;
  tokens: BackendToken[];
  speaker?: string;
  tone?: string;
  translation?: string;
};
export type SceneCardResult = {
  scene?: AnitabiScene;
  situation?: string;
  lines?: SceneCardLine[];
  dialogueSource?: string | null;
  note?: string;
  error?: string;
  message?: string;
};
export type AnitabiScenesResult = {
  bgmId?: number;
  scenes?: AnitabiScene[];
  error?: string;
  message?: string;
};

export async function anitabiScenes(url: string, bgmId: number): Promise<AnitabiScenesResult> {
  const r = await fetch(`${base(url)}/anitabi-scenes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bgm_id: bgmId }),
  });
  return (await r.json()) as AnitabiScenesResult;
}

export async function sceneCard(
  url: string,
  opts: { bgmId: number; anilistId?: number | null; index?: number; window?: number; context?: string }
): Promise<SceneCardResult> {
  const r = await fetch(`${base(url)}/scene-card`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bgm_id: opts.bgmId,
      anilist_id: opts.anilistId ?? null,
      index: opts.index ?? 0,
      window: opts.window ?? 20,
      context: opts.context ?? '',
    }),
  });
  return (await r.json()) as SceneCardResult;
}
