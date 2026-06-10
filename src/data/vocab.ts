/**
 * 일본어 학습 플래시카드 데이터셋.
 * 덱(deck): N5 / N4 기초 단어 + 여행 + 애니에서 자주 나오는 표현.
 */

export type Deck = 'N5' | 'N4' | '여행' | '애니' | '내 단어';

export type Flashcard = {
  id: string;
  /** 일본어 (한자/가나) */
  term: string;
  /** 읽기 (히라가나·가타카나) */
  reading: string;
  /** 한국어 뜻 */
  meaning: string;
  /** 예문 (일본어) */
  example: string;
  /** 예문 뜻 (한국어) */
  exampleKo: string;
  deck: Deck;
};

export const DECKS: Deck[] = ['N5', 'N4', '여행', '애니', '내 단어'];

export const DECK_EMOJI: Record<Deck, string> = {
  N5: '🌱',
  N4: '🌿',
  여행: '✈️',
  애니: '📺',
  '내 단어': '📝',
};

export const CARDS: Flashcard[] = [
  // ── N5 기초 ──
  { id: 'n5-taberu', term: '食べる', reading: 'たべる', meaning: '먹다', example: 'りんごを食べる。', exampleKo: '사과를 먹는다.', deck: 'N5' },
  { id: 'n5-nomu', term: '飲む', reading: 'のむ', meaning: '마시다', example: '水を飲む。', exampleKo: '물을 마신다.', deck: 'N5' },
  { id: 'n5-iku', term: '行く', reading: 'いく', meaning: '가다', example: '学校へ行く。', exampleKo: '학교에 간다.', deck: 'N5' },
  { id: 'n5-miru', term: '見る', reading: 'みる', meaning: '보다', example: '映画を見る。', exampleKo: '영화를 본다.', deck: 'N5' },
  { id: 'n5-ookii', term: '大きい', reading: 'おおきい', meaning: '크다', example: '大きい犬だ。', exampleKo: '큰 개다.', deck: 'N5' },
  { id: 'n5-chiisai', term: '小さい', reading: 'ちいさい', meaning: '작다', example: '小さい猫。', exampleKo: '작은 고양이.', deck: 'N5' },
  { id: 'n5-gakkou', term: '学校', reading: 'がっこう', meaning: '학교', example: '学校は楽しい。', exampleKo: '학교는 즐겁다.', deck: 'N5' },
  { id: 'n5-tomodachi', term: '友達', reading: 'ともだち', meaning: '친구', example: '友達と遊ぶ。', exampleKo: '친구와 논다.', deck: 'N5' },
  { id: 'n5-kyou', term: '今日', reading: 'きょう', meaning: '오늘', example: '今日は晴れだ。', exampleKo: '오늘은 맑다.', deck: 'N5' },
  { id: 'n5-mizu', term: '水', reading: 'みず', meaning: '물', example: '水をください。', exampleKo: '물 주세요.', deck: 'N5' },
  { id: 'n5-hon', term: '本', reading: 'ほん', meaning: '책', example: '本を読む。', exampleKo: '책을 읽는다.', deck: 'N5' },
  { id: 'n5-takai', term: '高い', reading: 'たかい', meaning: '비싸다 / 높다', example: 'この本は高い。', exampleKo: '이 책은 비싸다.', deck: 'N5' },
  { id: 'n5-atarashii', term: '新しい', reading: 'あたらしい', meaning: '새롭다', example: '新しい靴。', exampleKo: '새 신발.', deck: 'N5' },
  { id: 'n5-jikan', term: '時間', reading: 'じかん', meaning: '시간', example: '時間がない。', exampleKo: '시간이 없다.', deck: 'N5' },
  { id: 'n5-suki', term: '好き', reading: 'すき', meaning: '좋아함', example: '猫が好きだ。', exampleKo: '고양이를 좋아한다.', deck: 'N5' },
  { id: 'n5-namae', term: '名前', reading: 'なまえ', meaning: '이름', example: 'お名前は？', exampleKo: '이름이 뭐예요?', deck: 'N5' },

  // ── N4 ──
  { id: 'n4-yakusoku', term: '約束', reading: 'やくそく', meaning: '약속', example: '約束を守る。', exampleKo: '약속을 지킨다.', deck: 'N4' },
  { id: 'n4-shoukai', term: '紹介', reading: 'しょうかい', meaning: '소개', example: '友達を紹介する。', exampleKo: '친구를 소개한다.', deck: 'N4' },
  { id: 'n4-keiken', term: '経験', reading: 'けいけん', meaning: '경험', example: 'いい経験になった。', exampleKo: '좋은 경험이 되었다.', deck: 'N4' },
  { id: 'n4-annai', term: '案内', reading: 'あんない', meaning: '안내', example: '道を案内する。', exampleKo: '길을 안내한다.', deck: 'N4' },
  { id: 'n4-chuui', term: '注意', reading: 'ちゅうい', meaning: '주의', example: '足元に注意。', exampleKo: '발밑 주의.', deck: 'N4' },
  { id: 'n4-chigau', term: '違う', reading: 'ちがう', meaning: '다르다 / 틀리다', example: '答えが違う。', exampleKo: '답이 다르다.', deck: 'N4' },
  { id: 'n4-kimeru', term: '決める', reading: 'きめる', meaning: '정하다', example: '行き先を決める。', exampleKo: '행선지를 정한다.', deck: 'N4' },
  { id: 'n4-harau', term: '払う', reading: 'はらう', meaning: '지불하다', example: 'お金を払う。', exampleKo: '돈을 낸다.', deck: 'N4' },
  { id: 'n4-sagasu', term: '探す', reading: 'さがす', meaning: '찾다', example: '駅を探す。', exampleKo: '역을 찾는다.', deck: 'N4' },
  { id: 'n4-nareru', term: '慣れる', reading: 'なれる', meaning: '익숙해지다', example: '生活に慣れる。', exampleKo: '생활에 익숙해진다.', deck: 'N4' },
  { id: 'n4-isogu', term: '急ぐ', reading: 'いそぐ', meaning: '서두르다', example: '急ぎましょう。', exampleKo: '서두릅시다.', deck: 'N4' },
  { id: 'n4-yotei', term: '予定', reading: 'よてい', meaning: '예정', example: '明日の予定は？', exampleKo: '내일 예정은?', deck: 'N4' },

  // ── 여행 ──
  { id: 'tr-eki', term: '駅', reading: 'えき', meaning: '역', example: '駅はどこですか。', exampleKo: '역이 어디예요?', deck: '여행' },
  { id: 'tr-kippu', term: '切符', reading: 'きっぷ', meaning: '표', example: '切符を買う。', exampleKo: '표를 산다.', deck: '여행' },
  { id: 'tr-yoyaku', term: '予約', reading: 'よやく', meaning: '예약', example: 'ホテルを予約する。', exampleKo: '호텔을 예약한다.', deck: '여행' },
  { id: 'tr-kankou', term: '観光', reading: 'かんこう', meaning: '관광', example: '観光地を回る。', exampleKo: '관광지를 돈다.', deck: '여행' },
  { id: 'tr-michi', term: '道', reading: 'みち', meaning: '길', example: '道に迷った。', exampleKo: '길을 잃었다.', deck: '여행' },
  { id: 'tr-shashin', term: '写真', reading: 'しゃしん', meaning: '사진', example: '写真を撮る。', exampleKo: '사진을 찍는다.', deck: '여행' },
  { id: 'tr-omiyage', term: 'お土産', reading: 'おみやげ', meaning: '기념품 / 선물', example: 'お土産を買う。', exampleKo: '기념품을 산다.', deck: '여행' },
  { id: 'tr-chizu', term: '地図', reading: 'ちず', meaning: '지도', example: '地図を見る。', exampleKo: '지도를 본다.', deck: '여행' },
  { id: 'tr-nimotsu', term: '荷物', reading: 'にもつ', meaning: '짐', example: '荷物が重い。', exampleKo: '짐이 무겁다.', deck: '여행' },
  { id: 'tr-ryougae', term: '両替', reading: 'りょうがえ', meaning: '환전', example: '円に両替する。', exampleKo: '엔으로 환전한다.', deck: '여행' },
  { id: 'tr-kaisatsu', term: '改札', reading: 'かいさつ', meaning: '개찰구', example: '改札を出る。', exampleKo: '개찰구를 나간다.', deck: '여행' },
  { id: 'tr-norikae', term: '乗り換え', reading: 'のりかえ', meaning: '환승', example: 'ここで乗り換える。', exampleKo: '여기서 갈아탄다.', deck: '여행' },

  // ── 애니 표현 ──
  { id: 'an-seichi', term: '聖地巡礼', reading: 'せいちじゅんれい', meaning: '성지순례', example: '聖地巡礼に行く。', exampleKo: '성지순례를 간다.', deck: '애니' },
  { id: 'an-ganbaru', term: '頑張る', reading: 'がんばる', meaning: '힘내다 / 노력하다', example: '頑張って！', exampleKo: '힘내!', deck: '애니' },
  { id: 'an-daijoubu', term: '大丈夫', reading: 'だいじょうぶ', meaning: '괜찮아', example: 'もう大丈夫だ。', exampleKo: '이제 괜찮아.', deck: '애니' },
  { id: 'an-nakama', term: '仲間', reading: 'なかま', meaning: '동료', example: '大切な仲間。', exampleKo: '소중한 동료.', deck: '애니' },
  { id: 'an-yume', term: '夢', reading: 'ゆめ', meaning: '꿈', example: '夢を叶える。', exampleKo: '꿈을 이룬다.', deck: '애니' },
  { id: 'an-shinjiru', term: '信じる', reading: 'しんじる', meaning: '믿다', example: '自分を信じる。', exampleKo: '자신을 믿는다.', deck: '애니' },
  { id: 'an-unmei', term: '運命', reading: 'うんめい', meaning: '운명', example: 'これは運命だ。', exampleKo: '이건 운명이야.', deck: '애니' },
  { id: 'an-zettai', term: '絶対', reading: 'ぜったい', meaning: '절대 / 꼭', example: '絶対に勝つ。', exampleKo: '반드시 이긴다.', deck: '애니' },
  { id: 'an-shikatanai', term: '仕方ない', reading: 'しかたない', meaning: '어쩔 수 없다', example: 'もう仕方ない。', exampleKo: '이젠 어쩔 수 없어.', deck: '애니' },
  { id: 'an-kawaii', term: 'かわいい', reading: 'かわいい', meaning: '귀엽다', example: 'その猫はかわいい。', exampleKo: '그 고양이는 귀엽다.', deck: '애니' },
];

export function getCardById(id: string): Flashcard | undefined {
  return CARDS.find((c) => c.id === id);
}

export function deckCounts(): Record<Deck, number> {
  const counts = { N5: 0, N4: 0, 여행: 0, 애니: 0 } as Record<Deck, number>;
  for (const c of CARDS) counts[c.deck] += 1;
  return counts;
}
