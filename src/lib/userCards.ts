/**
 * 사용자가 '보며 공부' 중 저장한 단어 보관소 (AsyncStorage).
 * 저장한 단어는 SRS 복습 풀(data/cards.ts ALL_CARDS와 합쳐짐)에 들어간다.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Flashcard } from '@/data/vocab';
import type { JishoEntry } from '@/lib/jisho';

const KEY = 'anitabi:userCards:v1';

export async function loadUserCards(): Promise<Flashcard[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Flashcard[]) : [];
  } catch {
    return [];
  }
}

async function save(cards: Flashcard[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(cards));
  } catch {
    // ignore
  }
}

/** 단어 저장 (term 기준 중복은 최신으로 교체). 갱신된 전체 목록 반환. */
export async function addUserCard(card: Flashcard): Promise<Flashcard[]> {
  const cards = await loadUserCards();
  const filtered = cards.filter((c) => c.term !== card.term);
  const next = [card, ...filtered];
  await save(next);
  return next;
}

export async function removeUserCard(id: string): Promise<Flashcard[]> {
  const cards = await loadUserCards();
  const next = cards.filter((c) => c.id !== id);
  await save(next);
  return next;
}

/** Jisho 조회 결과 + 한국어 메모 + 출처로 학습 카드를 만든다 */
export function buildUserCard(
  entry: JishoEntry,
  koMemo: string,
  source: string
): Flashcard {
  const meaningKo = koMemo.trim();
  const meaningEn = entry.meanings.slice(0, 3).join(', ');
  return {
    id: `u:${entry.word}`,
    term: entry.word,
    reading: entry.reading,
    meaning: meaningKo ? `${meaningKo}${meaningEn ? ` (${meaningEn})` : ''}` : meaningEn || '뜻 미입력',
    example: source,
    exampleKo: '',
    deck: '내 단어',
  };
}
