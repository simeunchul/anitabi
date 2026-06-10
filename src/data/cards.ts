/**
 * SRS 복습에 사용하는 전체 단어 카드 풀.
 * 장면에서 나온 단어(SCENE_CARDS)를 우선하고, 기본 단어(CARDS)를 더한다.
 * term 기준 중복은 제거(장면 단어가 우선).
 */

import { CARDS, type Flashcard } from './vocab';
import { SCENE_CARDS } from './scenes';

export const ALL_CARDS: Flashcard[] = (() => {
  const byTerm = new Map<string, Flashcard>();
  for (const c of [...SCENE_CARDS, ...CARDS]) {
    if (!byTerm.has(c.term)) byTerm.set(c.term, c);
  }
  return [...byTerm.values()];
})();

export function getCardById(id: string): Flashcard | undefined {
  return ALL_CARDS.find((c) => c.id === id);
}
