/**
 * 가벼운 SRS(간격 반복) 엔진 — Leitner 박스 방식.
 * 카드별 학습 상태를 AsyncStorage에 저장한다.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Flashcard } from '@/data/vocab';

const STORAGE_KEY = 'anitabi:srs:v1';
const DAY = 24 * 60 * 60 * 1000;

/** 박스(1~5)별 다음 복습까지 간격 */
const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 21]; // index = box-1

export type Rating = 'again' | 'hard' | 'easy';

export type CardState = {
  box: number; // 1~5
  due: number; // 다음 복습 예정 timestamp(ms)
  reps: number; // 복습 횟수
};

export type States = Record<string, CardState>;

export async function loadStates(): Promise<States> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as States) : {};
  } catch {
    return {};
  }
}

export async function saveStates(states: States): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(states));
  } catch {
    // 저장 실패는 조용히 무시 (다음 저장 때 다시 시도)
  }
}

/** 평가 결과로 새 카드 상태를 계산 (순수 함수) */
export function applyRating(prev: CardState | undefined, rating: Rating, now: number): CardState {
  const box = prev?.box ?? 1;
  const reps = (prev?.reps ?? 0) + 1;
  let nextBox: number;
  if (rating === 'again') nextBox = 1;
  else if (rating === 'hard') nextBox = box; // 같은 박스 유지
  else nextBox = Math.min(box + 1, BOX_INTERVAL_DAYS.length); // easy → 한 단계 위

  const intervalDays = BOX_INTERVAL_DAYS[nextBox - 1];
  return { box: nextBox, reps, due: now + intervalDays * DAY };
}

/** 학습한(상태가 있는) 카드 수 */
export function studiedCount(states: States): number {
  return Object.keys(states).length;
}

/**
 * 카드들을 복습 풀에 넣는다(이미 있으면 그대로).
 * 장면 학습을 마쳤을 때 그 장면의 단어들을 '오늘 복습' 대상으로 만든다.
 * 변경이 있으면 새 states를, 없으면 기존 states를 반환.
 */
export function seedCards(states: States, ids: string[], now: number): States {
  let changed = false;
  const next: States = { ...states };
  for (const id of ids) {
    if (!next[id]) {
      next[id] = { box: 1, due: now, reps: 0 };
      changed = true;
    }
  }
  return changed ? next : states;
}

/** 지금 복습 예정 + 새 카드 수 */
export function dueCount(cards: Flashcard[], states: States, now: number): number {
  return cards.filter((c) => {
    const st = states[c.id];
    return !st || st.due <= now;
  }).length;
}

/**
 * 학습 세션을 구성한다.
 * 복습 예정 카드 + 새 카드를 섞어 최대 `size`장.
 */
export function buildSession(
  cards: Flashcard[],
  states: States,
  now: number,
  opts: { size?: number; newLimit?: number } = {}
): Flashcard[] {
  const size = opts.size ?? 20;
  const newLimit = opts.newLimit ?? 10;

  const due: Flashcard[] = [];
  const fresh: Flashcard[] = [];
  for (const c of cards) {
    const st = states[c.id];
    if (!st) fresh.push(c);
    else if (st.due <= now) due.push(c);
  }
  due.sort((a, b) => (states[a.id]?.due ?? 0) - (states[b.id]?.due ?? 0));
  const session = [...due, ...fresh.slice(0, newLimit)];
  return session.slice(0, size);
}
