/**
 * Jisho 사전 API로 일본어 단어를 조회한다.
 * 읽기 + 영어 뜻 + JLPT 레벨을 가져오고, 한국어 뜻은 사용자가 메모로 덧붙인다.
 * (모바일/네이티브에서는 CORS 영향 없음. 웹 미리보기에서는 막힐 수 있음.)
 */

export type JishoEntry = {
  word: string;
  reading: string;
  /** 영어 뜻 목록 */
  meanings: string[];
  partsOfSpeech: string[];
  /** 예: 'N5' */
  jlpt?: string;
};

export async function lookupWord(keyword: string): Promise<JishoEntry | null> {
  const q = keyword.trim();
  if (!q) return null;
  try {
    const res = await fetch(
      `https://jisho.org/api/v1/search/words?keyword=${encodeURIComponent(q)}`
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: JishoRaw[] };
    const first = json.data?.[0];
    if (!first) return null;
    const jp = first.japanese?.[0] ?? {};
    const sense = first.senses?.[0] ?? {};
    const jlpt = (first.jlpt ?? [])[0]?.replace('jlpt-', '').toUpperCase();
    return {
      word: jp.word ?? q,
      reading: jp.reading ?? '',
      meanings: sense.english_definitions ?? [],
      partsOfSpeech: sense.parts_of_speech ?? [],
      jlpt,
    };
  } catch {
    return null;
  }
}

type JishoRaw = {
  japanese?: { word?: string; reading?: string }[];
  senses?: { english_definitions?: string[]; parts_of_speech?: string[] }[];
  jlpt?: string[];
};
