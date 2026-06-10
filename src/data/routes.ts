/**
 * 여행 코스(루트).
 *  - THEME_ROUTES: 여러 작품을 묶은 큐레이션 테마 코스
 *  - ANIME_ROUTES: 한 작품의 여러 성지를 잇는 애니별 코스 (spots.ts의 배열 순서 = 추천 동선)
 * 거리/소요는 좌표로부터 자동 계산. 동선은 실제 자료 기반으로 큐레이션됨.
 */

import { getSpotById, SPOTS, type AnimeSpot } from './spots';

export type RouteKind = 'theme' | 'anime';

export type Route = {
  id: string;
  kind: RouteKind;
  title: string;
  emoji: string;
  region: string;
  summary: string;
  season?: string;
  transport?: string;
  /** 방문 순서대로의 성지 id */
  spotIds: string[];
};

/** 여러 작품을 묶은 테마 코스 */
export const THEME_ROUTES: Route[] = [
  {
    id: 'tokyo-day', kind: 'theme', title: '도쿄 애니 성지 1일 코스', emoji: '🗼', region: '도쿄',
    summary: '너의 이름은·러브라이브·슈타인즈 게이트·언어의 정원·카드캡터 사쿠라를 하루에.',
    season: '사계절 (봄 벚꽃 추천)', transport: 'JR·도쿄메트로 1일권',
    spotIds: ['ccsakura-tokyotower', 'kotonoha-azumaya', 'kiminonawa-suga', 'lovelive-kanda', 'steinsgate-akiba'],
  },
  {
    id: 'shinkai-gifu', kind: 'theme', title: '신카이 마코토 & 기후 순례', emoji: '☄️', region: '기후',
    summary: '너의 이름은의 히다후루카와부터 빙과의 다카야마, 목소리의 형태의 오가키까지.',
    season: '가을 단풍 / 봄', transport: 'JR 다카야마 본선 + 도보. 1박 추천',
    spotIds: ['kiminonawa-hida', 'hyouka-oldtown', 'koenokatachi-ogaki'],
  },
  {
    id: 'kansai-kyoto-shiga', kind: 'theme', title: '간사이 청춘 코스 (교토·시가)', emoji: '🍵', region: '교토·시가',
    summary: '타마코 마켓의 상점가, 유포니엄의 우지, 케이온의 토요사토 학교를 잇는 청춘 루트.',
    season: '봄·가을', transport: '게이한·JR + 오미 철도',
    spotIds: ['tamako-demachi', 'eupho-uji-bridge', 'kon-toyosato'],
  },
  {
    id: 'shonan-coast', kind: 'theme', title: '쇼난·누마즈 해안 코스', emoji: '🌊', region: '가나가와·시즈오카',
    summary: '슬램덩크의 가마쿠라 건널목과 러브라이브 선샤인의 누마즈, 바다를 따라가는 코스.',
    season: '여름', transport: '에노덴 + JR 도카이도선',
    spotIds: ['slamdunk-kamakura', 'aqours-byuo'],
  },
  {
    id: 'saitama-day', kind: 'theme', title: '사이타마 당일치기 코스', emoji: '🎀', region: '사이타마',
    summary: '러키스타의 와시노미야 신사와 아노하나의 지치부, 도쿄 근교 성지 두 곳.',
    season: '사계절', transport: '도부·치치부 철도',
    spotIds: ['luckystar-washinomiya', 'anohana-oldbridge'],
  },
];

/** 애니별 코스의 큐레이션 동선 요약 (실제 자료 기반) */
const ANIME_ROUTE_SUMMARY: Record<string, string> = {
  bocchi: '남쪽 가나자와핫케이에서 에노시마를 둘러본 뒤 도쿄 도심(시모키타자와→신주쿠→오차노미즈)으로 북상하면 이동이 최소화돼요.',
  kon: '시가현 도요사토 소학교를 본 뒤 교토로 이동해 슈가쿠인·기타야마·다카라가이케를 돌고 데마치야나기·가모가와 델타로 마무리.',
  kiminonawa: '도쿄 신주쿠·요츠야의 스가 신사 클러스터를 먼저 돌고, 기후현 히다후루카와 클러스터를 순회해요.',
  kotonoha: '신주쿠역→신주쿠문 입장→핵심 무대 정자→센다가야문·역→도코모 빌딩까지 도보로 잇는 신주쿠 단일 코스.',
  lovelive: '오토노키자카 학원에서 출발해 아키하바라 거리를 거쳐 간다묘진·오토코자카를 돌고 아사쿠사 가미나리몬으로 마무리.',
  aqours: '누마즈역에서 뷰오를 본 뒤 우치우라로 남하해 나가하마성터·미노우라·야스다야를 거쳐 아와시마 신사로 마무리하는 해안 코스.',
  slamdunk: '가타세에노시마에서 에노덴을 따라 시치리가하마·가마쿠라고코마에 건널목을 거쳐 가마쿠라역으로 마무리하는 쇼난 해안 코스.',
  yurucamp: '북쪽 다카봇치 고원·홋타라카시 온천에서 시작해 미노부를 지나 후모톳파라·고안 캠프장의 후지산 절경으로 마무리.',
  eupho: '케이한 우지역에서 우지바시·강변 산책로를 거쳐 우지 신사를 지나 다이키치산 전망대로 오르는 도보 코스.',
  hyouka: '북쪽 히다 고교에서 시작해 도서관·가지바시·옛 거리를 거쳐 남쪽 히에 신사로 내려오는 다카야마 도보 코스.',
  anohana: '지치부역 인근 신사·조린지를 둘러본 뒤 상징적인 지치부바시와 히츠지야마 공원을 거쳐 무쿠 신사로 마무리.',
  garupan: '오아라이역에서 상점가·사카나야 본점을 거쳐 이소사키 신사를 참배한 뒤 마린타워·마이와이 시장으로 이어지는 해변 코스.',
};

/** 한 작품의 성지가 2곳 이상이면 spots.ts의 배열 순서대로 애니별 코스를 만든다 */
function buildAnimeRoutes(): Route[] {
  const byAnime = new Map<string, AnimeSpot[]>();
  for (const s of SPOTS) {
    const list = byAnime.get(s.animeId) ?? [];
    list.push(s);
    byAnime.set(s.animeId, list);
  }

  const routes: Route[] = [];
  for (const [animeId, spots] of byAnime) {
    if (spots.length < 2) continue;
    const regions = [...new Set(spots.map((s) => s.region))].join('·');
    routes.push({
      id: `a-${animeId}`,
      kind: 'anime',
      title: `${spots[0].anime} 코스`,
      emoji: spots[0].emoji,
      region: regions,
      summary: ANIME_ROUTE_SUMMARY[animeId] ?? `${spots[0].anime}의 성지 ${spots.length}곳을 잇는 추천 코스.`,
      spotIds: spots.map((s) => s.id),
    });
  }
  return routes.sort((a, b) => b.spotIds.length - a.spotIds.length);
}

export const ANIME_ROUTES: Route[] = buildAnimeRoutes();

export const ROUTES: Route[] = [...THEME_ROUTES, ...ANIME_ROUTES];

export function getRouteById(id: string): Route | undefined {
  return ROUTES.find((r) => r.id === id);
}

export function getRouteSpots(route: Route): AnimeSpot[] {
  return route.spotIds.map(getSpotById).filter((s): s is AnimeSpot => Boolean(s));
}
