/**
 * 애니메이션 성지순례(聖地巡礼) 데이터셋.
 *
 * 좌표는 anitabi.cn(聖地순례 오픈 DB)과 일본어 위키피디아 GeoHack 등 실제 출처에서
 * 검증해 가져온 값입니다. 작품(animeId)별로 묶이며, 배열 순서 = 추천 방문 순서(코스).
 * 각 장소엔 유형(spotType)이 있습니다.
 */

export type SpotType =
  | '명장면'
  | '라이브하우스'
  | '일상'
  | '상점'
  | '학교'
  | '신사·절'
  | '역·교통'
  | '자연·전망'
  | '온천'
  | '성·유적';

export const SPOT_TYPE_EMOJI: Record<SpotType, string> = {
  명장면: '🎬',
  라이브하우스: '🎤',
  일상: '🍙',
  상점: '🛍️',
  학교: '🏫',
  '신사·절': '⛩️',
  '역·교통': '🚉',
  '자연·전망': '🏞️',
  온천: '♨️',
  '성·유적': '🏯',
};

export type AnimeSpot = {
  id: string;
  animeId: string;
  anime: string;
  animeJa: string;
  emoji: string;
  spotType: SpotType;
  title: string;
  titleJa: string;
  lat: number;
  lng: number;
  region: string;
  prefecture: string;
  description: string;
  accessTip: string;
  wikiTitle?: string;
};

export const SPOTS: AnimeSpot[] = [
  // ── 봇치 더 락 (bgm 328609) ──
  { id: 'bocchi-kanazawahakkei', animeId: 'bocchi', anime: '봇치 더 락', animeJa: 'ぼっち・ざ・ろっく！', emoji: '🤘', spotType: '역·교통', title: '가나자와핫케이(시사이드라인)', titleJa: '金沢シーサイドライン下広場', lat: 35.3303, lng: 139.6231, region: '가나가와', prefecture: '가나가와현', description: '고토 히토리(봇치)의 고향이자 등하교 장면으로 자주 등장하는 가나자와핫케이 일대.', accessTip: '게이큐선·시사이드라인 가나자와핫케이역 하차.', wikiTitle: '金沢八景駅' },
  { id: 'bocchi-katase-enoshima', animeId: 'bocchi', anime: '봇치 더 락', animeJa: 'ぼっち・ざ・ろっく！', emoji: '🤘', spotType: '역·교통', title: '가타세에노시마역', titleJa: '片瀬江ノ島駅', lat: 35.3093, lng: 139.4828, region: '가나가와', prefecture: '가나가와현', description: '9화 에노시마 여행 에피소드에 등장하는 용궁 모양의 명물 역사.', accessTip: '오다큐 에노시마선 가타세에노시마역 하차.', wikiTitle: '片瀬江ノ島駅' },
  { id: 'bocchi-enoshima-torii', animeId: 'bocchi', anime: '봇치 더 락', animeJa: 'ぼっち・ざ・ろっく！', emoji: '🤘', spotType: '신사·절', title: '에노시마 신사 큰 도리이', titleJa: '江島神社 大鳥居', lat: 35.3007, lng: 139.4803, region: '가나가와', prefecture: '가나가와현', description: '9화 멤버들이 에노시마를 걷는 장면에 나오는 붉은 큰 도리이.', accessTip: '가타세에노시마역에서 벤텐바시를 건너 도보 약 15분.', wikiTitle: '江島神社' },
  { id: 'bocchi-shelter', animeId: 'bocchi', anime: '봇치 더 락', animeJa: 'ぼっち・ざ・ろっく！', emoji: '🤘', spotType: '라이브하우스', title: '시모키타자와 SHELTER', titleJa: '下北沢SHELTER', lat: 35.6615, lng: 139.6694, region: '도쿄', prefecture: '도쿄도', description: "결속밴드의 홈 라이브하우스 'STARRY'의 모델이 된 실제 라이브하우스.", accessTip: '오다큐선·게이오 이노카시라선 시모키타자와역에서 도보 약 3분.', wikiTitle: '下北沢' },
  { id: 'bocchi-shinjuku-loft', animeId: 'bocchi', anime: '봇치 더 락', animeJa: 'ぼっち・ざ・ろっく！', emoji: '🤘', spotType: '라이브하우스', title: '신주쿠 LOFT', titleJa: '新宿LOFT', lat: 35.6954, lng: 139.7025, region: '도쿄', prefecture: '도쿄도', description: '10화 대형 라이브 무대로 등장하는 신주쿠의 유명 라이브하우스.', accessTip: '신주쿠역 서쪽 출구에서 도보 약 7분.' },
  { id: 'bocchi-ochanomizu', animeId: 'bocchi', anime: '봇치 더 락', animeJa: 'ぼっち・ざ・ろっく！', emoji: '🤘', spotType: '상점', title: '이시바시 악기 오차노미즈 본점', titleJa: 'イシバシ楽器 御茶ノ水本店', lat: 35.6992, lng: 139.7631, region: '도쿄', prefecture: '도쿄도', description: '12화 봇치가 기타를 보러 가는 악기점 거리로 유명한 오차노미즈의 악기점.', accessTip: 'JR 오차노미즈역에서 악기 거리로 도보 약 3분.', wikiTitle: '御茶ノ水駅' },

  // ── 케이온! (bgm 1424) ──
  { id: 'kon-toyosato', animeId: 'kon', anime: '케이온!', animeJa: 'けいおん！', emoji: '🎸', spotType: '학교', title: '도요사토 소학교 구 교사군', titleJa: '豊郷小学校旧校舎群', lat: 35.202944, lng: 136.233694, region: '시가', prefecture: '시가현', description: "방과후 티타임의 무대 '사쿠라가오카 고교' 모델이 된 등록유형문화재 교사로 케이온 최대 성지.", accessTip: '오미철도 도요사토역에서 도보 약 10분.', wikiTitle: '豊郷小学校' },
  { id: 'kon-shugakuin', animeId: 'kon', anime: '케이온!', animeJa: 'けいおん！', emoji: '🎸', spotType: '역·교통', title: '슈가쿠인역', titleJa: '修学院駅', lat: 35.0505, lng: 135.7904, region: '교토', prefecture: '교토부', description: '멤버들의 자택 인근 역으로 통학 장면에 자주 등장한다.', accessTip: '에이잔전철 에이잔본선 슈가쿠인역 하차.', wikiTitle: '修学院駅' },
  { id: 'kon-kitayama', animeId: 'kon', anime: '케이온!', animeJa: 'けいおん！', emoji: '🎸', spotType: '일상', title: '기타야마도리', titleJa: '北山通', lat: 35.0521, lng: 135.7861, region: '교토', prefecture: '교토부', description: '유이의 집 주변 거리로 일상 산책·등하교 장면의 배경이 되는 교토 기타야마 일대.', accessTip: '지하철 가라스마선 기타야마역에서 도보권.' },
  { id: 'kon-takaragaike', animeId: 'kon', anime: '케이온!', animeJa: 'けいおん！', emoji: '🎸', spotType: '자연·전망', title: '다카라가이케', titleJa: '宝ヶ池', lat: 35.0578, lng: 135.778, region: '교토', prefecture: '교토부', description: '합숙·산책 장면 등에 등장하는 잔잔한 호수 공원.', accessTip: '지하철 가라스마선 고쿠사이카이칸역에서 도보 약 10분.', wikiTitle: '宝ヶ池' },
  { id: 'kon-demachiyanagi', animeId: 'kon', anime: '케이온!', animeJa: 'けいおん！', emoji: '🎸', spotType: '역·교통', title: '데마치야나기역', titleJa: '叡山電鉄出町柳駅', lat: 35.0306, lng: 135.7732, region: '교토', prefecture: '교토부', description: '에이잔전철 환승 장면에 등장하는 시발역.', accessTip: '게이한 본선·에이잔전철 데마치야나기역 하차.', wikiTitle: '出町柳駅' },
  { id: 'kon-kamogawa', animeId: 'kon', anime: '케이온!', animeJa: 'けいおん！', emoji: '🎸', spotType: '자연·전망', title: '가모가와 델타(삼각주)', titleJa: '鴨川デルタ', lat: 35.0294, lng: 135.7717, region: '교토', prefecture: '교토부', description: '멤버들이 강가에서 쉬는 장면으로 등장하는 가모가와 삼각주.', accessTip: '데마치야나기역에서 도보 약 3분.' },

  // ── 너의 이름은 (bgm 160209) ──
  { id: 'kiminonawa-shinjuku', animeId: 'kiminonawa', anime: '너의 이름은', animeJa: '君の名は。', emoji: '☄️', spotType: '역·교통', title: '신주쿠역 남쪽 출구', titleJa: '新宿駅南口', lat: 35.6892, lng: 139.7006, region: '도쿄', prefecture: '도쿄도', description: '도쿄를 오가는 타키의 일상과 거리 풍경이 자주 등장하는 신주쿠 일대의 관문.', accessTip: 'JR 신주쿠역 남쪽 출구로 나오면 바로.', wikiTitle: '新宿駅' },
  { id: 'kiminonawa-yotsuya', animeId: 'kiminonawa', anime: '너의 이름은', animeJa: '君の名は。', emoji: '☄️', spotType: '역·교통', title: '요츠야역', titleJa: '四ツ谷駅', lat: 35.6866, lng: 139.7311, region: '도쿄', prefecture: '도쿄도', description: '타키의 도쿄 생활과 스가 신사 일대로 향하는 거점이 되는 역.', accessTip: 'JR 중앙·소부선, 도쿄메트로 요츠야역.', wikiTitle: '四ツ谷駅' },
  { id: 'kiminonawa-suga', animeId: 'kiminonawa', anime: '너의 이름은', animeJa: '君の名は。', emoji: '☄️', spotType: '신사·절', title: '스가 신사', titleJa: '須賀神社', lat: 35.685306, lng: 139.722444, region: '도쿄', prefecture: '도쿄도', description: '영화 마지막에 타키와 미츠하가 붉은 난간 계단에서 재회하는 가장 상징적인 명장면의 무대.', accessTip: 'JR 요츠야역에서 도보 약 10분.', wikiTitle: '須賀神社 (新宿区)' },
  { id: 'kiminonawa-hida', animeId: 'kiminonawa', anime: '너의 이름은', animeJa: '君の名は。', emoji: '☄️', spotType: '역·교통', title: '히다후루카와역', titleJa: '飛騨古川駅', lat: 36.2367278, lng: 137.1896556, region: '기후', prefecture: '기후현', description: '타키 일행이 미츠하의 마을을 찾아 도착하는 기후현 파트의 출발점.', accessTip: 'JR 다카야마 본선 히다후루카와역 하차.', wikiTitle: '飛騨古川駅' },
  { id: 'kiminonawa-library', animeId: 'kiminonawa', anime: '너의 이름은', animeJa: '君の名は。', emoji: '☄️', spotType: '일상', title: '히다시 도서관', titleJa: '飛騨市図書館', lat: 36.23806, lng: 137.185528, region: '기후', prefecture: '기후현', description: '타키가 이토모리 마을의 재해 기록을 조사하는 도서관의 실제 모델.', accessTip: '히다후루카와역에서 도보 약 5분.' },
  { id: 'kiminonawa-keta', animeId: 'kiminonawa', anime: '너의 이름은', animeJa: '君の名は。', emoji: '☄️', spotType: '신사·절', title: '케타와카미야 신사', titleJa: '気多若宮神社', lat: 36.239472, lng: 137.197861, region: '기후', prefecture: '기후현', description: '미츠하가 사는 미야미즈 신사의 모델로 여겨지는 신사.', accessTip: '히다후루카와역에서 도보 약 20분, 마을 외곽 언덕.', wikiTitle: '気多若宮神社' },

  // ── 언어의 정원 (bgm 58949) ──
  { id: 'kotonoha-shinjuku', animeId: 'kotonoha', anime: '언어의 정원', animeJa: '言の葉の庭', emoji: '🌧️', spotType: '역·교통', title: '신주쿠역 플랫폼', titleJa: 'JR新宿駅ホーム', lat: 35.6907, lng: 139.7001, region: '도쿄', prefecture: '도쿄도', description: '타카오의 통학과 도시 일상이 그려지는 신주쿠역 플랫폼 풍경.', accessTip: 'JR 신주쿠역 내 플랫폼.', wikiTitle: '新宿駅' },
  { id: 'kotonoha-shinjukumon', animeId: 'kotonoha', anime: '언어의 정원', animeJa: '言の葉の庭', emoji: '🌧️', spotType: '역·교통', title: '신주쿠 교엔 신주쿠문', titleJa: '新宿御苑 新宿門', lat: 35.6886, lng: 139.7071, region: '도쿄', prefecture: '도쿄도', description: '타카오가 비 오는 아침마다 정원으로 들어가는 입구.', accessTip: '신주쿠역 남쪽 출구에서 도보 약 10분.', wikiTitle: '新宿御苑' },
  { id: 'kotonoha-azumaya', animeId: 'kotonoha', anime: '언어의 정원', animeJa: '言の葉の庭', emoji: '🌧️', spotType: '자연·전망', title: '일본정원 정자(아즈마야)', titleJa: '東屋', lat: 35.6847, lng: 139.7081, region: '도쿄', prefecture: '도쿄도', description: '타카오와 유키노가 비 오는 날마다 만나는 작품의 중심 무대인 정자.', accessTip: '신주쿠 교엔 일본정원 구역 안, 연못 근처.', wikiTitle: '新宿御苑' },
  { id: 'kotonoha-sendagayamon', animeId: 'kotonoha', anime: '언어의 정원', animeJa: '言の葉の庭', emoji: '🌧️', spotType: '역·교통', title: '신주쿠 교엔 센다가야문', titleJa: '千駄ヶ谷門', lat: 35.6822, lng: 139.7087, region: '도쿄', prefecture: '도쿄도', description: '유키노가 정원으로 드나들 때 이용하는 또 다른 출입문.', accessTip: 'JR 센다가야역에서 도보 약 5분.' },
  { id: 'kotonoha-sendagaya', animeId: 'kotonoha', anime: '언어의 정원', animeJa: '言の葉の庭', emoji: '🌧️', spotType: '역·교통', title: '센다가야역', titleJa: '千駄ヶ谷駅', lat: 35.6813, lng: 139.711, region: '도쿄', prefecture: '도쿄도', description: '인물들이 신주쿠 교엔으로 향할 때 거치는 역.', accessTip: 'JR 중앙·소부선 센다가야역 하차.', wikiTitle: '千駄ケ谷駅' },
  { id: 'kotonoha-docomo', animeId: 'kotonoha', anime: '언어의 정원', animeJa: '言の葉の庭', emoji: '🌧️', spotType: '자연·전망', title: 'NTT 도코모 요요기 빌딩', titleJa: 'NTTドコモ代々木ビル', lat: 35.6846, lng: 139.7031, region: '도쿄', prefecture: '도쿄도', description: '신주쿠 교엔 너머로 보이는 상징적인 시계탑 빌딩.', accessTip: '신주쿠 교엔 안이나 인근 거리에서 조망.', wikiTitle: 'NTTドコモ代々木ビル' },

  // ── 러브라이브! (bgm 49294) ──
  { id: 'lovelive-otonokizaka', animeId: 'lovelive', anime: '러브라이브!', animeJa: 'ラブライブ！', emoji: '🎤', spotType: '학교', title: '오토노키자카 학원(모델 지역)', titleJa: '音ノ木坂学院', lat: 35.711, lng: 139.5731, region: '도쿄', prefecture: '도쿄도', description: "μ's가 다니는 폐교 위기의 사립학교 오토노키자카 학원의 모델 지역.", accessTip: 'JR 센다가야역 또는 고쿠리쓰쿄기조역에서 도보권.' },
  { id: 'lovelive-udx', animeId: 'lovelive', anime: '러브라이브!', animeJa: 'ラブライブ！', emoji: '🎤', spotType: '역·교통', title: '아키하바라 UDX', titleJa: '秋葉原UDX', lat: 35.6996, lng: 139.7724, region: '도쿄', prefecture: '도쿄도', description: '오프닝 등에 등장하는 아키하바라의 상징적 복합 빌딩.', accessTip: 'JR 아키하바라역 전기상가 출구에서 도보 약 3분.', wikiTitle: '秋葉原UDX' },
  { id: 'lovelive-kandacross', animeId: 'lovelive', anime: '러브라이브!', animeJa: 'ラブライブ！', emoji: '🎤', spotType: '일상', title: '간다우체국 앞 교차로', titleJa: '神田郵便局前交差点', lat: 35.6981, lng: 139.7686, region: '도쿄', prefecture: '도쿄도', description: '아키하바라 거리의 일상 장면 배경 교차로.', accessTip: 'JR 아키하바라역에서 도보 약 5분, 만세이바시 근처.' },
  { id: 'lovelive-kanda', animeId: 'lovelive', anime: '러브라이브!', animeJa: 'ラブライブ！', emoji: '🎤', spotType: '신사·절', title: '간다묘진', titleJa: '神田明神', lat: 35.702028, lng: 139.767889, region: '도쿄', prefecture: '도쿄도', description: "μ's의 정신적 거점이자 콜라보 흔적이 가득한 작품 상징 신사.", accessTip: 'JR 오차노미즈역 또는 아키하바라역에서 도보 약 7분.', wikiTitle: '神田明神' },
  { id: 'lovelive-otokozaka', animeId: 'lovelive', anime: '러브라이브!', animeJa: 'ラブライブ！', emoji: '🎤', spotType: '명장면', title: '오토코자카(남자 계단)', titleJa: '男坂', lat: 35.7013, lng: 139.7683, region: '도쿄', prefecture: '도쿄도', description: "간다묘진 옆 가파른 돌계단으로 μ's가 트레이닝하는 명장면 무대.", accessTip: '간다묘진 경내 남쪽에 인접.' },
  { id: 'lovelive-kaminarimon', animeId: 'lovelive', anime: '러브라이브!', animeJa: 'ラブライブ！', emoji: '🎤', spotType: '신사·절', title: '가미나리몬(아사쿠사)', titleJa: '雷門', lat: 35.711, lng: 139.7963, region: '도쿄', prefecture: '도쿄도', description: '극장판 등에 등장하는 아사쿠사 센소지의 상징 대문.', accessTip: '지하철 아사쿠사역에서 도보 약 2분.', wikiTitle: '雷門' },

  // ── 러브라이브! 선샤인!! (bgm 165553) ──
  { id: 'aqours-numazu-sta', animeId: 'aqours', anime: '러브라이브! 선샤인!!', animeJa: 'ラブライブ！サンシャイン!!', emoji: '☀️', spotType: '역·교통', title: '누마즈역', titleJa: '沼津駅', lat: 35.1037, lng: 138.8595, region: '시즈오카', prefecture: '시즈오카현', description: '순례의 출발 거점으로 북쪽 출구 광장이 작중에 그려진다.', accessTip: 'JR 도카이도선 누마즈역, 내포행 버스 환승 지점.', wikiTitle: '沼津駅' },
  { id: 'aqours-byuo', animeId: 'aqours', anime: '러브라이브! 선샤인!!', animeJa: 'ラブライブ！サンシャイン!!', emoji: '☀️', spotType: '자연·전망', title: '누마즈항 대전망 수문 뷰오', titleJa: '沼津港大型展望水門びゅうお', lat: 35.08139, lng: 138.85444, region: '시즈오카', prefecture: '시즈오카현', description: '11화에서 인물들이 중요한 대화를 나누는 누마즈항의 거대 전망 수문.', accessTip: '누마즈역 남쪽 출구에서 누마즈항행 버스로 약 15분.', wikiTitle: 'びゅうお' },
  { id: 'aqours-nagahama', animeId: 'aqours', anime: '러브라이브! 선샤인!!', animeJa: 'ラブライブ！サンシャイン!!', emoji: '☀️', spotType: '성·유적', title: '나가하마성터', titleJa: '長浜城跡', lat: 35.0181, lng: 138.888, region: '시즈오카', prefecture: '시즈오카현', description: '6화 PV 촬영 장면에 등장하며 후지산 전망이 펼쳐지는 수군 성터.', accessTip: "우치우라 방면 버스 '나가하마조시' 정류장 하차." },
  { id: 'aqours-minno', animeId: 'aqours', anime: '러브라이브! 선샤인!!', animeJa: 'ラブライブ！サンシャイン!!', emoji: '☀️', spotType: '상점', title: '미노우라 종합안내소', titleJa: '三の浦総合案内所', lat: 35.0176, lng: 138.8933, region: '시즈오카', prefecture: '시즈오카현', description: 'Aqours 자료와 굿즈가 모인 팬 순례의 거점 안내소.', accessTip: "우치우라행 버스 '미노우라칸코안나이조' 하차 바로 앞." },
  { id: 'aqours-yasudaya', animeId: 'aqours', anime: '러브라이브! 선샤인!!', animeJa: 'ラブライブ！サンシャイン!!', emoji: '☀️', spotType: '온천', title: '야스다야 여관(주인공 집 모델)', titleJa: '安田屋旅館', lat: 35.0241, lng: 138.8987, region: '시즈오카', prefecture: '시즈오카현', description: '주인공 다카미 치카의 온천 여관집 모델이 된 국가 등록 유형문화재.', accessTip: "누마즈역에서 우치우라행 버스 '세이엔지마에' 하차 도보권." },
  { id: 'aqours-awashima', animeId: 'aqours', anime: '러브라이브! 선샤인!!', animeJa: 'ラブライブ！サンシャイン!!', emoji: '☀️', spotType: '신사·절', title: '아와시마 신사', titleJa: '淡島神社', lat: 35.033, lng: 138.8877, region: '시즈오카', prefecture: '시즈오카현', description: '섬 정상의 신사로 9화 등에서 Aqours가 참배하는 우치우라의 상징.', accessTip: '아와시마 마린파크 연락선 도항 후 도보 약 25분 등산.' },

  // ── 슬램덩크 (bgm 1608) ──
  { id: 'slamdunk-katase', animeId: 'slamdunk', anime: '슬램덩크', animeJa: 'スラムダンク', emoji: '🏀', spotType: '역·교통', title: '가타세에노시마역', titleJa: '片瀬江ノ島駅', lat: 35.3016, lng: 139.4784, region: '가나가와', prefecture: '가나가와현', description: '용궁성 모양의 역사로 원정 이동 장면 배경.', accessTip: '오다큐 에노시마선 가타세에노시마역.', wikiTitle: '片瀬江ノ島駅' },
  { id: 'slamdunk-inamuragasaki', animeId: 'slamdunk', anime: '슬램덩크', animeJa: 'スラムダンク', emoji: '🏀', spotType: '자연·전망', title: '이나무라가사키', titleJa: '稲村ヶ崎', lat: 35.3012, lng: 139.499, region: '가나가와', prefecture: '가나가와현', description: '에노시마와 후지산을 바라보는 석양 명소로 바닷가 장면의 모델.', accessTip: '에노덴 이나무라가사키역에서 도보 5분.', wikiTitle: '稲村ヶ崎' },
  { id: 'slamdunk-shichirigahama', animeId: 'slamdunk', anime: '슬램덩크', animeJa: 'スラムダンク', emoji: '🏀', spotType: '자연·전망', title: '시치리가하마 해안', titleJa: '七里ヶ浜海岸', lat: 35.3039, lng: 139.4888, region: '가나가와', prefecture: '가나가와현', description: '에노시마를 배경으로 한 쇼난 바닷가 풍경이 곳곳에 등장.', accessTip: '에노덴 시치리가하마역에서 도보로 바로.', wikiTitle: '七里ヶ浜' },
  { id: 'slamdunk-kamakura-sta', animeId: 'slamdunk', anime: '슬램덩크', animeJa: 'スラムダンク', emoji: '🏀', spotType: '역·교통', title: '가마쿠라 고교 앞 역', titleJa: '鎌倉高校前駅', lat: 35.307, lng: 139.4946, region: '가나가와', prefecture: '가나가와현', description: '바다를 끼고 있는 에노덴 역으로 학생들의 등굣길 배경.', accessTip: '에노덴 가마쿠라고코마에역 하차.', wikiTitle: '鎌倉高校前駅' },
  { id: 'slamdunk-kamakura', animeId: 'slamdunk', anime: '슬램덩크', animeJa: 'スラムダンク', emoji: '🏀', spotType: '명장면', title: '가마쿠라 고교 앞 건널목', titleJa: '鎌倉高校前踏切', lat: 35.3074, lng: 139.4965, region: '가나가와', prefecture: '가나가와현', description: '오프닝에서 사쿠라기와 하루코가 마주치는, 슬램덩크 성지의 상징 건널목.', accessTip: '가마쿠라고코마에역 바로 앞. 주말엔 인파 주의.' },
  { id: 'slamdunk-kamakura-eki', animeId: 'slamdunk', anime: '슬램덩크', animeJa: 'スラムダンク', emoji: '🏀', spotType: '역·교통', title: '가마쿠라역', titleJa: '鎌倉駅', lat: 35.3196, lng: 139.5506, region: '가나가와', prefecture: '가나가와현', description: '쇼호쿠 멤버들의 이동 거점으로 원정 장면에 등장하는 역.', accessTip: 'JR 요코스카선·에노덴 가마쿠라역.', wikiTitle: '鎌倉駅' },

  // ── 유루캠프△ (bgm 207195) ──
  { id: 'yurucamp-takabocchi', animeId: 'yurucamp', anime: '유루캠프△', animeJa: 'ゆるキャン△', emoji: '⛺', spotType: '자연·전망', title: '다카봇치 고원 전망 광장', titleJa: '高ボッチ高原 展望広場', lat: 36.1313, lng: 138.035, region: '나가노', prefecture: '나가노현', description: '5화에서 스와호와 후지산을 한눈에 담는 고원 전망 명소.', accessTip: '자가용 필수, 겨울철 도로 통제 유의.', wikiTitle: '高ボッチ高原' },
  { id: 'yurucamp-hottarakashi', animeId: 'yurucamp', anime: '유루캠프△', animeJa: 'ゆるキャン△', emoji: '⛺', spotType: '온천', title: '홋타라카시 온천', titleJa: 'ほったらかし温泉', lat: 35.7065, lng: 138.652, region: '야마나시', prefecture: '야마나시현', description: '후지산과 고후 분지를 내려다보는 전망 노천탕.', accessTip: 'JR 야마나시시역에서 자가용 약 15분.', wikiTitle: 'ほったらかし温泉' },
  { id: 'yurucamp-shimobe', animeId: 'yurucamp', anime: '유루캠프△', animeJa: 'ゆるキャン△', emoji: '⛺', spotType: '학교', title: '옛 시모베 초·중학교 터', titleJa: '旧下部小・中学校跡', lat: 35.4477, lng: 138.4807, region: '야마나시', prefecture: '야마나시현', description: '린이 다니는 모토스 고등학교의 모델이 된 폐교 부지.', accessTip: '미노부선 가이토키와역에서 도보권.' },
  { id: 'yurucamp-eishodo', animeId: 'yurucamp', anime: '유루캠프△', animeJa: 'ゆるキャン△', emoji: '⛺', spotType: '상점', title: '에이쇼도(미노부 만주)', titleJa: '栄昇堂', lat: 35.3615, lng: 138.4522, region: '야마나시', prefecture: '야마나시현', description: '8화에서 야외활동 동아리가 사 먹은 미노부 만주를 파는 노포 화과자점.', accessTip: '미노부선 미노부역에서 도보 약 10분.' },
  { id: 'yurucamp-fumotoppara', animeId: 'yurucamp', anime: '유루캠프△', animeJa: 'ゆるキャン△', emoji: '⛺', spotType: '자연·전망', title: '후모톳파라 캠프장', titleJa: 'ふもとっぱらキャンプ場', lat: 35.4011, lng: 138.5607, region: '야마나시', prefecture: '시즈오카현', description: '2화에 등장하는 드넓은 초원과 후지산 전경이 펼쳐지는 인기 캠프장.', accessTip: '신후지역·후지노미야에서 자가용 이동.' },
  { id: 'yurucamp-kouan', animeId: 'yurucamp', anime: '유루캠프△', animeJa: 'ゆるキャン△', emoji: '⛺', spotType: '자연·전망', title: '고안 캠프장', titleJa: '浩庵キャンプ場', lat: 35.4734, lng: 138.5734, region: '야마나시', prefecture: '야마나시현', description: '1화에서 나데시코와 린이 만난, 모토스호 너머 후지산이 보이는 상징 캠프장.', accessTip: '자가용이 편하며 모토스역에서 버스 접근.', wikiTitle: '本栖湖' },

  // ── 울려라! 유포니엄 (bgm 115908) ──
  { id: 'eupho-keihan-uji', animeId: 'eupho', anime: '울려라! 유포니엄', animeJa: '響け！ユーフォニアム', emoji: '🎺', spotType: '역·교통', title: '케이한 우지역', titleJa: '京阪宇治駅', lat: 34.894583, lng: 135.806336, region: '교토', prefecture: '교토부', description: '순례의 출발점이 되는 특징적인 돔 형태의 역사.', accessTip: '케이한 우지선 종착역.', wikiTitle: '宇治駅 (京阪)' },
  { id: 'eupho-uji-bridge', animeId: 'eupho', anime: '울려라! 유포니엄', animeJa: '響け！ユーフォニアム', emoji: '🎺', spotType: '명장면', title: '우지바시', titleJa: '宇治橋', lat: 34.892944, lng: 135.806222, region: '교토', prefecture: '교토부', description: '쿠미코가 강을 향해 마음을 외치는 상징적인 다리로 작품의 대표 무대.', accessTip: '케이한 우지역에서 도보 약 3분.', wikiTitle: '宇治橋 (宇治市)' },
  { id: 'eupho-ajirogi', animeId: 'eupho', anime: '울려라! 유포니엄', animeJa: '響け！ユーフォニアム', emoji: '🎺', spotType: '일상', title: '아지로기노미치(쿠미코 벤치)', titleJa: 'あじろぎの道', lat: 34.8896, lng: 135.8082, region: '교토', prefecture: '교토부', description: '강변 산책로로 쿠미코가 앉던 벤치 등 일상 장면이 펼쳐지는 곳.', accessTip: '우지바시 서쪽 끝에서 강을 따라 남쪽으로.' },
  { id: 'eupho-ujijinja', animeId: 'eupho', anime: '울려라! 유포니엄', animeJa: '響け！ユーフォニアム', emoji: '🎺', spotType: '신사·절', title: '우지 신사', titleJa: '宇治神社', lat: 34.8910472, lng: 135.8107, region: '교토', prefecture: '교토부', description: '등장인물들이 지나는 참배길과 함께 작중에 묘사된 신사.', accessTip: '우지바시 동쪽 끝에서 사와라비노미치를 따라.', wikiTitle: '宇治神社' },
  { id: 'eupho-daikichiyama', animeId: 'eupho', anime: '울려라! 유포니엄', animeJa: '響け！ユーフォニアム', emoji: '🎺', spotType: '자연·전망', title: '다이키치산 전망대', titleJa: '大吉山展望台', lat: 34.8926, lng: 135.8125, region: '교토', prefecture: '교토부', description: '쿠미코와 레이나가 밤에 올라 합주하는 명장면의 무대.', accessTip: '우지 신사 부근 등산로로 약 15분.', wikiTitle: '仏徳山' },

  // ── 빙과 (bgm 27364) ──
  { id: 'hyouka-hida-hs', animeId: 'hyouka', anime: '빙과', animeJa: '氷菓', emoji: '🔍', spotType: '학교', title: '히다 고등학교(가미야마 고교 모델)', titleJa: '斐太高校', lat: 36.157194, lng: 137.258111, region: '기후', prefecture: '기후현', description: '주인공들이 다니는 가미야마 고교의 모델로 등굣길과 교문이 그대로 등장.', accessTip: 'JR 다카야마역에서 도보 약 25분 또는 버스.', wikiTitle: '岐阜県立斐太高等学校' },
  { id: 'hyouka-library', animeId: 'hyouka', anime: '빙과', animeJa: '氷菓', emoji: '🔍', spotType: '일상', title: '다카야마시 도서관 칸쇼칸', titleJa: '高山市図書館 煥章館', lat: 36.143485, lng: 137.262341, region: '기후', prefecture: '기후현', description: '작중 도서관 장면의 모델이 된 시설로 외관이 인상적으로 그려진다.', accessTip: 'JR 다카야마역에서 도보 약 12분.', wikiTitle: '高山市図書館' },
  { id: 'hyouka-kajibashi', animeId: 'hyouka', anime: '빙과', animeJa: '氷菓', emoji: '🔍', spotType: '명장면', title: '가지바시 교차로', titleJa: '鍛冶橋交差点', lat: 36.1429, lng: 137.2575, region: '기후', prefecture: '기후현', description: 'OP와 본편에 등장하는 미야가와 강의 다리 교차로로 캐릭터 동상으로도 유명.', accessTip: '옛 거리 입구이자 아침시장 부근.' },
  { id: 'hyouka-oldtown', animeId: 'hyouka', anime: '빙과', animeJa: '氷菓', emoji: '🔍', spotType: '상점', title: '옛 거리(가미산노마치)', titleJa: '古い町並（上三之町）', lat: 36.1415, lng: 137.2595, region: '기후', prefecture: '기후현', description: '전통 가옥이 늘어선 다카야마 옛 거리로 상점가 배경으로 자주 쓰인다.', accessTip: '다카야마역에서 도보 약 10분.' },
  { id: 'hyouka-hie', animeId: 'hyouka', anime: '빙과', animeJa: '氷菓', emoji: '🔍', spotType: '신사·절', title: '히에 신사(아라쿠스 신사 모델)', titleJa: '日枝神社', lat: 36.133194, lng: 137.261417, region: '기후', prefecture: '기후현', description: '오레키 가 맞은편 아라쿠스 신사의 모델로 석사자와 참배길이 등장.', accessTip: '다카야마역에서 남쪽으로 도보 약 20분.', wikiTitle: '日枝神社 (高山市)' },

  // ── 아노하나 (bgm 137645) ──
  { id: 'anohana-chichibujinja', animeId: 'anohana', anime: '아노하나', animeJa: 'あの花', emoji: '🌼', spotType: '신사·절', title: '지치부 신사', titleJa: '秩父神社', lat: 35.9966, lng: 139.0841, region: '사이타마', prefecture: '사이타마현', description: '지치부의 중심 신사로 시가지 산책 장면의 배경.', accessTip: '지치부 철도 지치부역에서 도보 약 3분.', wikiTitle: '秩父神社' },
  { id: 'anohana-jorinji', animeId: 'anohana', anime: '아노하나', animeJa: 'あの花', emoji: '🌼', spotType: '신사·절', title: '조린지', titleJa: '定林寺', lat: 36.0056, lng: 139.0842, region: '사이타마', prefecture: '사이타마현', description: '평화버스터즈 멤버들이 모이던 절로 여러 차례 등장하는 핵심 성지.', accessTip: '세이부 지치부역에서 도보 약 15분, 한정 에마.' },
  { id: 'anohana-oldbridge', animeId: 'anohana', anime: '아노하나', animeJa: 'あの花', emoji: '🌼', spotType: '명장면', title: '구 지치부바시', titleJa: '旧秩父橋', lat: 36.0187, lng: 139.0863, region: '사이타마', prefecture: '사이타마현', description: '오프닝과 본편에 반복 등장하는 작품의 상징적인 아치교.', accessTip: '지치부 철도 오노역에서 도보 약 12분.', wikiTitle: '秩父橋' },
  { id: 'anohana-chichibubashi', animeId: 'anohana', anime: '아노하나', animeJa: 'あの花', emoji: '🌼', spotType: '명장면', title: '지치부바시', titleJa: '秩父橋', lat: 36.018111, lng: 139.085972, region: '사이타마', prefecture: '사이타마현', description: '구 지치부바시 옆에 놓인 현재의 다리로 강가 풍경의 무대.', accessTip: '구 지치부바시 바로 상류 쪽에 인접.', wikiTitle: '秩父橋' },
  { id: 'anohana-hitsujiyama', animeId: 'anohana', anime: '아노하나', animeJa: 'あの花', emoji: '🌼', spotType: '자연·전망', title: '히츠지야마 공원 시바자쿠라 언덕', titleJa: '羊山公園 芝桜の丘', lat: 35.9811, lng: 139.0885, region: '사이타마', prefecture: '사이타마현', description: '봄철 잔디벚꽃이 만개해 지치부 시가지를 내려다보는 공원.', accessTip: '세이부 지치부역에서 도보 약 20분.', wikiTitle: '羊山公園' },
  { id: 'anohana-mukujinja', animeId: 'anohana', anime: '아노하나', animeJa: 'あの花', emoji: '🌼', spotType: '신사·절', title: '무쿠 신사', titleJa: '椋神社', lat: 36.0455, lng: 139.0328, region: '사이타마', prefecture: '사이타마현', description: '클라이맥스의 류세이(용세) 불꽃 발사 장면 무대가 된 신사.', accessTip: '시가지에서 떨어져 있어 차량 이용 권장.', wikiTitle: '椋神社' },

  // ── 걸즈 앤 판처 (bgm 40310) ──
  { id: 'garupan-oarai-sta', animeId: 'garupan', anime: '걸즈 앤 판처', animeJa: 'ガールズ&パンツァー', emoji: '🚜', spotType: '역·교통', title: '오아라이역', titleJa: '大洗駅', lat: 36.315275, lng: 140.5627139, region: '이바라키', prefecture: '이바라키현', description: '순례의 출발점이 되는 역으로 굿즈와 안내가 가득하다.', accessTip: '가시마 임해철도 오아라이역 하차.', wikiTitle: '大洗駅' },
  { id: 'garupan-shotengai', animeId: 'garupan', anime: '걸즈 앤 판처', animeJa: 'ガールズ&パンツァー', emoji: '🚜', spotType: '상점', title: '이소하마초 상점가 거리', titleJa: '磯浜町商店街通り', lat: 36.3141, lng: 140.5707, region: '이바라키', prefecture: '이바라키현', description: '안코팀의 승리 퍼레이드 등 명장면 무대가 된 상점가 거리.', accessTip: '오아라이역에서 도보 약 10분, 캐릭터 패널.' },
  { id: 'garupan-sakanaya', animeId: 'garupan', anime: '걸즈 앤 판처', animeJa: 'ガールズ&パンツァー', emoji: '🚜', spotType: '상점', title: '사카나야 본점', titleJa: '肴屋本店', lat: 36.315, lng: 140.574, region: '이바라키', prefecture: '이바라키현', description: '작중 등장하는 상점가의 노포 여관으로 팬들이 즐겨 찾는 곳.', accessTip: '오아라이역에서 상점가 방향 도보 약 10분.' },
  { id: 'garupan-oarai-jinja', animeId: 'garupan', anime: '걸즈 앤 판처', animeJa: 'ガールズ&パンツァー', emoji: '🚜', spotType: '신사·절', title: '오아라이이소사키 신사', titleJa: '大洗磯前神社', lat: 36.31583, lng: 140.587444, region: '이바라키', prefecture: '이바라키현', description: '오아라이를 대표하는 신사로 작중 등장하는 팬들의 성지.', accessTip: '오아라이역에서 도보 약 30분 또는 순환버스.', wikiTitle: '大洗磯前神社' },
  { id: 'garupan-marine-tower', animeId: 'garupan', anime: '걸즈 앤 판처', animeJa: 'ガールズ&パンツァー', emoji: '🚜', spotType: '자연·전망', title: '오아라이 마린타워', titleJa: '大洗マリンタワー', lat: 36.3104, lng: 140.5705, region: '이바라키', prefecture: '이바라키현', description: '오아라이의 랜드마크 전망탑으로 작중 배경으로 등장.', accessTip: '오아라이역에서 도보 약 15분.', wikiTitle: '大洗マリンタワー' },
  { id: 'garupan-maiwai', animeId: 'garupan', anime: '걸즈 앤 판처', animeJa: 'ガールズ&パンツァー', emoji: '🚜', spotType: '상점', title: '오아라이 마이와이 시장', titleJa: '大洗まいわい市場', lat: 36.3097, lng: 140.5696, region: '이바라키', prefecture: '이바라키현', description: '걸판 갤러리와 굿즈가 모인 해변 쇼핑몰로 순례 거점.', accessTip: '오아라이역에서 도보 약 12분, 마린타워 인근.' },

  // ── 단일 성지 작품 (추후 멀티 장소 확장 예정) ──
  { id: 'steinsgate-akiba', animeId: 'steinsgate', anime: '슈타인즈 게이트', animeJa: 'STEINS;GATE', emoji: '⏳', spotType: '명장면', title: '아키하바라 라디오회관', titleJa: '秋葉原ラジオ会館', lat: 35.69897, lng: 139.77065, region: '도쿄', prefecture: '도쿄도', description: '오카베 일행의 미래 가젯 연구소가 있는 빌딩. 작중 핵심 사건의 무대.', accessTip: 'JR 아키하바라역 전기상가 출구 바로 앞.', wikiTitle: '秋葉原ラジオ会館' },
  { id: 'koenokatachi-ogaki', animeId: 'koenokatachi', anime: '목소리의 형태', animeJa: '聲の形', emoji: '🌸', spotType: '명장면', title: '오가키 미토리바시', titleJa: '大垣 美登鯉橋', lat: 35.36366, lng: 136.61657, region: '기후', prefecture: '기후현', description: '쇼야와 쇼코가 잉어에게 먹이를 주던 다리. 스이몬가와 수로를 따라 명장면이 이어짐.', accessTip: 'JR 오가키역에서 도보 약 15분.', wikiTitle: '大垣市' },
  { id: 'luckystar-washinomiya', animeId: 'luckystar', anime: '러키☆스타', animeJa: 'らき☆すた', emoji: '🎀', spotType: '신사·절', title: '와시노미야 신사', titleJa: '鷲宮神社', lat: 36.09923, lng: 139.70585, region: '사이타마', prefecture: '사이타마현', description: '카가미·츠카사 자매의 집 모델. 성지순례 문화를 대중화시킨 전설적인 장소.', accessTip: '도부 이세사키선 와시노미야역에서 도보 약 7분.', wikiTitle: '鷲宮神社' },
  { id: 'tamako-demachi', animeId: 'tamako', anime: '타마코 마켓', animeJa: 'たまこまーけっと', emoji: '🍡', spotType: '상점', title: '데마치 마스가타 상점가', titleJa: '出町桝形商店街', lat: 35.03012, lng: 135.77073, region: '교토', prefecture: '교토부', description: '타마코네 떡집 「티타마야」가 있는 상점가의 모델. 정겨운 아케이드 그대로.', accessTip: '게이한 데마치야나기역에서 도보 약 5분.', wikiTitle: '出町桝形商店街' },
  { id: 'ccsakura-tokyotower', animeId: 'ccsakura', anime: '카드캡터 사쿠라', animeJa: 'カードキャプターさくら', emoji: '🌸', spotType: '명장면', title: '도쿄 타워', titleJa: '東京タワー', lat: 35.65858, lng: 139.74543, region: '도쿄', prefecture: '도쿄도', description: '사쿠라의 꿈과 클로우 카드 장면에 반복 등장하는 도쿄의 상징.', accessTip: '도에이 오에도선 아카바네바시역에서 도보 약 5분.', wikiTitle: '東京タワー' },
  { id: 'sen-dogo', animeId: 'sen', anime: '센과 치히로 (모델)', animeJa: '千と千尋の神隠し', emoji: '🏮', spotType: '온천', title: '도고 온천 본관', titleJa: '道後温泉本館', lat: 33.85194, lng: 132.78639, region: '에히메', prefecture: '에히메현', description: '유바바의 온천장 「유야」의 모델로 자주 거론되는 일본 최고급 온천.', accessTip: '마쓰야마시 전차 도고온천역에서 도보 약 5분.', wikiTitle: '道後温泉本館' },
  { id: 'conan-hokuei', animeId: 'conan', anime: '명탐정 코난', animeJa: '名探偵コナン', emoji: '🔎', spotType: '상점', title: '아오야마 고쇼 고향관', titleJa: '青山剛昌ふるさと館', lat: 35.49063, lng: 133.733, region: '돗토리', prefecture: '돗토리현', description: '작가의 고향 호쿠에이초. 코난 동상·코난 거리가 이어지는 팬 성지.', accessTip: 'JR 유라역(코난역)에서 도보권.', wikiTitle: '青山剛昌ふるさと館' },
  { id: 'kimetsu-kamado', animeId: 'kimetsu', anime: '귀멸의 칼날 (모델)', animeJa: '鬼滅の刃', emoji: '⚔️', spotType: '신사·절', title: '호만구 가마도 신사', titleJa: '宝満宮竈門神社', lat: 33.539, lng: 130.556, region: '후쿠오카', prefecture: '후쿠오카현', description: '주인공 「카마도」와 이름이 같아 성지로 떠오른 신사. 단풍 명소.', accessTip: '다자이후역에서 버스.', wikiTitle: '宝満宮竈門神社' },
  { id: 'summerwars-ueda', animeId: 'summerwars', anime: '썸머워즈', animeJa: 'サマーウォーズ', emoji: '🌻', spotType: '성·유적', title: '우에다성', titleJa: '上田城', lat: 36.403, lng: 138.241, region: '나가노', prefecture: '나가노현', description: '진노우치 가문의 무대가 된 우에다. 성과 옛 저택가가 여름 분위기 그대로.', accessTip: '호쿠리쿠 신칸센 우에다역에서 도보 약 12분.', wikiTitle: '上田城' },
  { id: 'aot-oyama', animeId: 'aot', anime: '진격의 거인', animeJa: '進撃の巨人', emoji: '🗡️', spotType: '자연·전망', title: '오야마 댐 (동상)', titleJa: '大山ダム', lat: 33.25806, lng: 130.97194, region: '오이타', prefecture: '오이타현', description: '작가의 고향 히타. 엘런·미카사·아르민 동상이 댐 앞에 세워져 있음.', accessTip: 'JR 히타역에서 차로 약 30분. 렌터카 추천.', wikiTitle: '大山ダム' },
  { id: 'yourlie-nerima', animeId: 'yourlie', anime: '4월은 너의 거짓말', animeJa: '四月は君の嘘', emoji: '🎹', spotType: '일상', title: '네리마 도시마엔 주변', titleJa: '練馬・としまえん周辺', lat: 35.74465, lng: 139.6471, region: '도쿄', prefecture: '도쿄도', description: '코세이와 카오리가 거닐던 거리·역의 모델 지역. 봄 벚꽃 장면으로 유명.', accessTip: '세이부 이케부쿠로선 도시마엔역 주변.', wikiTitle: '練馬区' },
];

/** 작품별로 묶은 고유 애니 목록 (필터 칩 용) */
export type AnimeGroup = {
  animeId: string;
  anime: string;
  animeJa: string;
  emoji: string;
  count: number;
};

export const ANIME_GROUPS: AnimeGroup[] = Object.values(
  SPOTS.reduce<Record<string, AnimeGroup>>((acc, s) => {
    if (!acc[s.anime]) {
      acc[s.anime] = { animeId: s.animeId, anime: s.anime, animeJa: s.animeJa, emoji: s.emoji, count: 0 };
    }
    acc[s.anime].count += 1;
    return acc;
  }, {})
);

export function getSpotById(id: string): AnimeSpot | undefined {
  return SPOTS.find((s) => s.id === id);
}
