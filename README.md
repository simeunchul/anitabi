# アニ旅 · 아니타비

> **애니 성지를 찾아 떠나는 일본 여행 — 가는 길에 일본어까지.**
> 애니메이션 성지순례(聖地巡礼) 지도 · 일본어 학습 · 여행 회화를 한 앱에 담는 통합 모바일 앱.

Expo (React Native) + TypeScript로 만든 앱입니다.

## 시작하기

```bash
npm install        # 최초 1회
npm start          # 개발 서버 실행
```

터미널에 뜨는 **QR 코드를 휴대폰 [Expo Go](https://expo.dev/go) 앱으로 스캔**하면 바로 실행됩니다.
(웹 미리보기는 `w`, 안드로이드 에뮬레이터는 `a` 키)

### 다른 네트워크(원격)에서 테스트

폰과 PC가 **같은 와이파이가 아닐 때**(모바일 데이터, 원격 근무 등)는 터널 모드:

```bash
npm run tunnel     # = expo start --tunnel  (ngrok 사전 설치됨)
```

뜨는 QR을 Expo Go로 스캔하면 **어느 네트워크에서든** 접속됩니다. (코드가 있는 PC는 켜져 있어야 함. LAN보다 약간 느릴 수 있음.)

개발 서버 없이 폰에 설치해두고 쓰려면 EAS 프리뷰 빌드: `npx eas build -p android --profile preview` → APK 설치.

## 기능 현황 (로드맵)

| Phase | 모듈 | 상태 |
|-------|------|------|
| 1 (MVP) | 🗺️ **성지순례 지도** — 약 81곳(anitabi·위키 검증 좌표), 한 작품에 여러 장소(유형별), 작품별 필터, 상세(실제 장소 사진), 구글맵 길찾기 | ✅ 완료 |
| 1.5 | 🧭 **여행 코스** — 테마 코스 + **애니별 코스**(실제 자료 기반 동선 12개), 지도 폴리라인·순서별 정류장·구간 거리 | ✅ 완료 |
| 2 | 📖 **애니 보며 공부** — 유튜브 클립 + −10초 되감기·구간 반복·속도 + Jisho 단어 조회/저장, 장면 학습(TTS), 단어 SRS 복습 | ✅ 완료 |
| 3 | 💬 여행 회화 — 상황별 표현 + 발음(TTS) | ⏳ 예정 |
| 4 | 🏠 통합 — 즐겨찾기, 내 여행 일정, 오프라인 | ⏳ 예정 |

좌표는 anitabi.cn·일본어 위키 GeoHack에서 검증, 장소 사진은 위키피디아 REST API, 단어 학습 진도·저장 단어는 기기 내 `AsyncStorage`. 영상은 앱에 내장하지 않고 유튜브를 외부 참조하며, `src/lib/flags.ts`의 `watchAndStudy`로 켜고 끌 수 있습니다(배포 시 비활성화 권장).

## 프로젝트 구조

```
src/
├─ app/                      # expo-router 파일 기반 라우팅
│  ├─ _layout.tsx            # 루트 Stack (탭 + 상세)
│  ├─ (tabs)/
│  │  ├─ _layout.tsx         # 하단 4탭 네비게이션
│  │  ├─ index.tsx           # 홈 (브랜드/통계/오늘의 성지)
│  │  ├─ seichi.tsx          # 🗺️ 성지순례 지도 (MVP)
│  │  ├─ nihongo.tsx         # 일본어 (Phase 2)
│  │  └─ kaiwa.tsx           # 회화 (Phase 3)
│  └─ spot/[id].tsx          # 성지 상세 화면
├─ components/
│  └─ pilgrimage-map.tsx     # Leaflet + WebView 지도 (API 키 불필요)
└─ data/
   └─ spots.ts               # 애니 성지 시드 데이터셋
```

## 지도에 대해

`react-native-maps`(네이티브 빌드·Google Maps API 키 필요) 대신 **Leaflet + OpenStreetMap을 WebView**로 띄워 구현했습니다. API 키 없이 Expo Go에서 바로 동작하고 웹에서도 미리보기됩니다.

## 데이터 출처

`src/data/spots.ts`는 잘 알려진 애니 배경지 좌표를 직접 큐레이션한 시드 데이터입니다. 향후 [Anitabi](https://anitabi.cn) 오픈 API 연동으로 작품·성지 수를 확장할 예정입니다.
