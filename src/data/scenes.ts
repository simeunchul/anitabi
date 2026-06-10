/**
 * 「애니 장면으로 배우기」(회쌤니혼고식) 큐레이션 레슨 데이터셋.
 *
 * 각 레슨 = (선택)유튜브 클립 + 검증된 대사(읽기/번역/단어/문법노트).
 * 대사는 학습용으로 짧게 각색한 표현이며, 실제 영상은 저작권상 포함하지 않고
 * youtubeId가 있으면 유튜브로 임베드해 봅니다(없으면 TTS로 읽기 재생).
 * 읽기(reading)는 동음이의 오독을 막기 위해 사람이 검증한 값 — TTS도 이 읽기를 재생.
 *
 * 각 장면의 단어는 SRS 복습 풀로도 들어갑니다(→ data/cards.ts).
 */

import type { Flashcard } from './vocab';

export type SceneWord = { term: string; reading: string; meaning: string };

export type SceneLine = {
  /** 일본어 대사 */
  jp: string;
  /** 읽기 (요미가나) */
  reading: string;
  /** 한국어 번역 */
  ko: string;
  /** 이 문장의 핵심 단어 */
  words: SceneWord[];
  /** 문법 포인트 설명 (선택) */
  grammar?: string;
};

export type Scene = {
  id: string;
  animeId: string;
  anime: string;
  animeJa: string;
  emoji: string;
  /** 장면 설명 */
  title: string;
  level: 'N5' | 'N4';
  /** 유튜브 영상 id (있으면 클립 임베드) */
  youtubeId?: string;
  /** 클립 시작/끝 초 (선택) */
  start?: number;
  end?: number;
  /** 이 장면 클립을 찾기 위한 유튜브 검색어 */
  youtubeSearch?: string;
  /** 장면 스틸 이미지 URL (anitabi 등) — 있으면 "정지장면 보며 듣기"로 보여줌 */
  still?: string;
  /** 상황 한 줄 설명 (보며 공부 맥락 전달) */
  situation?: string;
  lines: SceneLine[];
};

export const SCENES: Scene[] = [
  {
    id: 'bocchi-invite',
    animeId: 'bocchi',
    anime: '봇치 더 락',
    animeJa: 'ぼっち・ざ・ろっく！',
    emoji: '🤘',
    title: '밴드에 권유받는 장면',
    level: 'N5',
    youtubeSearch: 'ぼっち・ざ・ろっく 一緒にバンドやらない シーン',
    still: 'https://image.anitabi.cn/points/328609/uqdj3kh28_1744843458012.jpg',
    situation: '시모키타자와 라이브하우스 거리 — 밴드에 들어오라는 권유를 받는 장면',
    lines: [
      {
        jp: '一緒にバンド、やらない？',
        reading: 'いっしょに ばんど、やらない？',
        ko: '같이 밴드 안 할래?',
        words: [
          { term: '一緒に', reading: 'いっしょに', meaning: '같이, 함께' },
          { term: 'バンド', reading: 'ばんど', meaning: '밴드' },
          { term: 'やる', reading: 'やる', meaning: '하다' },
        ],
        grammar: '동사 ない형 + ? → "~하지 않을래?" 권유 표현. (やる→やらない)',
      },
      {
        jp: 'えっ、私なんかでいいの？',
        reading: 'えっ、わたしなんかで いいの？',
        ko: '어, 나 같은 게 괜찮아?',
        words: [
          { term: '私', reading: 'わたし', meaning: '나, 저' },
          { term: 'なんか', reading: 'なんか', meaning: '~따위, ~같은 거' },
          { term: 'いい', reading: 'いい', meaning: '좋다, 괜찮다' },
        ],
        grammar: 'なんか: "~따위"로 자기를 낮춤. ~でいい: "~로(도) 괜찮다".',
      },
      {
        jp: 'うん、ギター弾けるんでしょ？',
        reading: 'うん、ぎたー ひけるんでしょ？',
        ko: '응, 기타 칠 수 있잖아?',
        words: [
          { term: 'ギター', reading: 'ぎたー', meaning: '기타' },
          { term: '弾く', reading: 'ひく', meaning: '(악기를) 치다, 켜다' },
        ],
        grammar: '弾ける(ひける)는 弾く(ひく)의 가능형 "칠 수 있다". ~んでしょ?: "~잖아(요)?" 확인.',
      },
    ],
  },
  {
    id: 'kiminonawa-name',
    animeId: 'kiminonawa',
    anime: '너의 이름은',
    animeJa: '君の名は。',
    emoji: '☄️',
    title: '서로의 이름을 묻는 장면',
    level: 'N5',
    youtubeSearch: '君の名は 君の名前は シーン',
    lines: [
      {
        jp: '君の名前は？',
        reading: 'きみの なまえは？',
        ko: '네 이름은?',
        words: [
          { term: '君', reading: 'きみ', meaning: '너, 당신' },
          { term: '名前', reading: 'なまえ', meaning: '이름' },
        ],
        grammar: '명사 + は? → "~은/는?" 으로 묻는 줄임 의문.',
      },
      {
        jp: '忘れたくない人がいる。',
        reading: 'わすれたくない ひとが いる。',
        ko: '잊고 싶지 않은 사람이 있어.',
        words: [
          { term: '忘れる', reading: 'わすれる', meaning: '잊다' },
          { term: '人', reading: 'ひと', meaning: '사람' },
          { term: 'いる', reading: 'いる', meaning: '(사람·동물이) 있다' },
        ],
        grammar: '~たくない: "~하고 싶지 않다" (희망 ~たい의 부정).',
      },
      {
        jp: '君の名は…',
        reading: 'きみの なは…',
        ko: '너의 이름은…',
        words: [{ term: '名', reading: 'な', meaning: '이름' }],
      },
    ],
  },
  {
    id: 'slamdunk-basket',
    animeId: 'slamdunk',
    anime: '슬램덩크',
    animeJa: 'スラムダンク',
    emoji: '🏀',
    title: '"농구 좋아하세요?" 장면',
    level: 'N4',
    youtubeSearch: 'スラムダンク バスケットは好きですか シーン',
    lines: [
      {
        jp: 'バスケットは好きですか？',
        reading: 'ばすけっとは すきですか？',
        ko: '농구 좋아하세요?',
        words: [
          { term: 'バスケット', reading: 'ばすけっと', meaning: '농구' },
          { term: '好き', reading: 'すき', meaning: '좋아함' },
        ],
        grammar: '好きだ는 な형용사. 정중 의문은 ~ですか.',
      },
      {
        jp: '大好きです。',
        reading: 'だいすきです。',
        ko: '정말 좋아해요.',
        words: [{ term: '大好き', reading: 'だいすき', meaning: '아주 좋아함' }],
        grammar: '大(だい)+ 명사 → "아주/매우". 大好き = 정말 좋아함.',
      },
      {
        jp: '今度こそ、勝つ。',
        reading: 'こんどこそ、かつ。',
        ko: '이번에야말로 이긴다.',
        words: [
          { term: '今度', reading: 'こんど', meaning: '이번, 다음번' },
          { term: '勝つ', reading: 'かつ', meaning: '이기다' },
        ],
        grammar: 'こそ: "바로/~야말로" 강조. 今度こそ = 이번에야말로.',
      },
    ],
  },
  {
    id: 'eupho-special',
    animeId: 'eupho',
    anime: '울려라! 유포니엄',
    animeJa: '響け！ユーフォニアム',
    emoji: '🎺',
    title: '전망대에서의 다짐 장면',
    level: 'N4',
    youtubeSearch: '響け！ユーフォニアム 特別になりたい シーン',
    lines: [
      {
        jp: '上手くなりたい。',
        reading: 'うまく なりたい。',
        ko: '잘하게 되고 싶어.',
        words: [
          { term: '上手い', reading: 'うまい', meaning: '능숙하다, 잘하다' },
          { term: 'なる', reading: 'なる', meaning: '~가 되다' },
        ],
        grammar: 'い형용사 어간 + く + なる → "~해지다". 上手い→上手くなる.',
      },
      {
        jp: '特別になりたいの。',
        reading: 'とくべつに なりたいの。',
        ko: '특별해지고 싶어.',
        words: [{ term: '特別', reading: 'とくべつ', meaning: '특별' }],
        grammar: 'な형용사 + に + なる → "~해지다". ~たい: 희망.',
      },
      {
        jp: '一緒に全国へ行こう。',
        reading: 'いっしょに ぜんこくへ いこう。',
        ko: '같이 전국대회에 가자.',
        words: [
          { term: '全国', reading: 'ぜんこく', meaning: '전국' },
          { term: '行く', reading: 'いく', meaning: '가다' },
        ],
        grammar: '동사 의지형 ~こう → "~하자". 行く→行こう. ~へ: 방향 "~로".',
      },
    ],
  },
  {
    id: 'lovelive-dream',
    animeId: 'lovelive',
    anime: '러브라이브!',
    animeJa: 'ラブライブ！',
    emoji: '🎤',
    title: '꿈을 향해 나아가는 장면',
    level: 'N5',
    youtubeSearch: 'ラブライブ みんなで叶える物語 シーン',
    lines: [
      {
        jp: 'みんなで叶える物語。',
        reading: 'みんなで かなえる ものがたり。',
        ko: '다 같이 이루는 이야기.',
        words: [
          { term: 'みんな', reading: 'みんな', meaning: '모두, 다 같이' },
          { term: '叶える', reading: 'かなえる', meaning: '(꿈을) 이루다' },
          { term: '物語', reading: 'ものがたり', meaning: '이야기' },
        ],
        grammar: '~で: "~로(수단·범위)". みんなで = 다 같이.',
      },
      {
        jp: '歌うことが好き。',
        reading: 'うたう ことが すき。',
        ko: '노래하는 걸 좋아해.',
        words: [
          { term: '歌う', reading: 'うたう', meaning: '노래하다' },
          { term: 'こと', reading: 'こと', meaning: '것, 일 (동사 명사화)' },
        ],
        grammar: '동사 사전형 + こと → "~하는 것" (동사의 명사화).',
      },
      {
        jp: '絶対に、諦めない。',
        reading: 'ぜったいに、あきらめない。',
        ko: '절대 포기하지 않아.',
        words: [
          { term: '絶対', reading: 'ぜったい', meaning: '절대' },
          { term: '諦める', reading: 'あきらめる', meaning: '포기하다' },
        ],
        grammar: '동사 ない형 → 부정 "~하지 않다". 諦める→諦めない.',
      },
    ],
  },
];

export function getSceneById(id: string): Scene | undefined {
  return SCENES.find((s) => s.id === id);
}

/** 장면의 모든 단어를 평탄화 (중복 term 제거) */
export function sceneWords(scene: Scene): SceneWord[] {
  const seen = new Set<string>();
  const out: SceneWord[] = [];
  for (const line of scene.lines) {
    for (const w of line.words) {
      if (!seen.has(w.term)) {
        seen.add(w.term);
        out.push(w);
      }
    }
  }
  return out;
}

/** 한 장면의 단어 → SRS 카드 id 목록 */
export function sceneCardIds(scene: Scene): string[] {
  return sceneWords(scene).map((w) => `sc:${w.term}`);
}

/** 모든 장면의 단어로 만든 플래시카드 (term 기준 중복 제거) */
export const SCENE_CARDS: Flashcard[] = (() => {
  const byTerm = new Map<string, Flashcard>();
  for (const scene of SCENES) {
    for (const line of scene.lines) {
      for (const w of line.words) {
        if (byTerm.has(w.term)) continue;
        byTerm.set(w.term, {
          id: `sc:${w.term}`,
          term: w.term,
          reading: w.reading,
          meaning: w.meaning,
          example: line.jp,
          exampleKo: line.ko,
          deck: '애니',
        });
      }
    }
  }
  return [...byTerm.values()];
})();
