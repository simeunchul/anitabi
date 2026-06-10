/**
 * 일본어 위키피디아 REST API로 실제 장소 사진을 가져온다.
 * 무료·핫링크 가능한 위키미디어 커먼즈 이미지를 사용.
 */

const cache = new Map<string, string | null>();

/**
 * 위키 문서명으로 대표 사진 URL을 가져온다.
 * 사진이 없으면 null. 결과는 메모리에 캐시.
 * @param title 일본어 위키피디아 문서명
 * @param width  원하는 가로 픽셀 (썸네일 URL을 업스케일)
 */
export async function fetchWikiImage(title: string, width = 700): Promise<string | null> {
  const key = `${title}@${width}`;
  if (cache.has(key)) return cache.get(key) ?? null;

  try {
    const url = `https://ja.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      cache.set(key, null);
      return null;
    }
    const json = (await res.json()) as {
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
    };
    const thumb = json.thumbnail?.source ?? null;
    const result = thumb ? upscaleThumb(thumb, width) : null;
    cache.set(key, result);
    return result;
  } catch {
    cache.set(key, null);
    return null;
  }
}

/** 위키미디어 썸네일 URL의 `/NNNpx-` 부분을 더 큰 너비로 교체 */
function upscaleThumb(thumbUrl: string, width: number): string {
  return thumbUrl.replace(/\/\d+px-/, `/${width}px-`);
}
