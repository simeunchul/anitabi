import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Stack } from 'expo-router';
import * as Speech from 'expo-speech';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import YoutubePlayer, { type YoutubeIframeRef } from 'react-native-youtube-iframe';

import { JpTokenizer, type Token } from '@/components/jp-tokenizer';
import { ThemedText } from '@/components/themed-text';
import type { Flashcard } from '@/data/vocab';
import {
  analyzeByFilename,
  analyzeText,
  analyzeUrl,
  checkHealth,
  loadBackendUrl,
  loadGeminiKey,
  saveBackendUrl,
  saveGeminiKey,
  type BackendLine,
  type BackendResult,
} from '@/lib/backend';
import { lookupWord, type JishoEntry } from '@/lib/jisho';
import { kataToHira } from '@/lib/kana';
import { addUserCard, buildUserCard } from '@/lib/userCards';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';
// 실측: Gemini 지연은 길이와 무관하지만 타임스탬프는 1분 넘으면 드리프트(120초→158초로 추정)
// → '이 장면 보기' 정확하려면 1분 청크가 최적. 요청은 영상당 ~23회(RPD 500이면 하루 ~21편, 충분)
const FIRST_SEG = 60;
const SEG = 60;

type NormToken = { surface: string; reading: string; base: string; content: boolean; meaning?: string };
type Line = { text: string; tokens: NormToken[]; start?: number | null; translation?: string };

function fmtTime(sec?: number | null): string | null {
  if (sec == null) return null;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function parseVideoId(input: string): string | undefined {
  const s = input.trim();
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  return undefined;
}

function splitLines(text: string): string[] {
  return text
    .replace(/([。！？!?])/g, '$1\n')
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function isContentInApp(t: Token): boolean {
  return /^(名詞|動詞|形容詞|副詞)/.test(t.pos) && t.reading.length > 0;
}

function normLines(bl: BackendLine[]): Line[] {
  return bl.map((l) => ({
    text: l.text,
    start: l.start,
    translation: l.translation,
    tokens: l.tokens.map((t) => ({
      surface: t.surface,
      reading: t.reading,
      base: t.lemma,
      content: t.content,
      meaning: t.meaning,
    })),
  }));
}

// 영상에서 프레임 5장 추출 → base64 (비전 식별용, 업로드 아님). 실패는 건너뜀(파일명 식별로 폴백)
// 개수보다 "뚜렷한 컷"이 중요 → 에피소드 전체에 펼쳐 뽑음(OP/ED 피해 캐릭터 컷 확률↑)
async function grabFrames(uri: string): Promise<string[]> {
  const times = [90000, 300000, 540000, 780000, 1020000]; // 1.5·5·9·13·17분 (ms)
  const out: string[] = [];
  for (const t of times) {
    try {
      const { uri: thumb } = await VideoThumbnails.getThumbnailAsync(uri, { time: t, quality: 0.5 });
      const b64 = await new File(thumb).base64();
      if (b64) out.push(b64);
    } catch {
      // 이 시각 프레임 실패(영상보다 뒤거나 추출 실패) → 건너뜀
    }
  }
  return out;
}

// 기기 내 영상 플레이어 (별도 컴포넌트 — 첨부 파일 있을 때만 마운트되어 expo-video 사용)
type LocalVideoHandle = { seekTo: (s: number) => void; seekBy: (d: number) => void };
const LocalVideo = forwardRef<LocalVideoHandle, { uri: string }>(function LocalVideo({ uri }, ref) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
  });
  useImperativeHandle(
    ref,
    () => ({
      seekTo: (s: number) => {
        try {
          player.currentTime = Math.max(0, s);
          player.play();
        } catch {}
      },
      seekBy: (d: number) => {
        try {
          player.currentTime = Math.max(0, (player.currentTime || 0) + d);
        } catch {}
      },
    }),
    [player]
  );
  return <VideoView player={player} style={styles.localVideo} nativeControls contentFit="contain" allowsFullscreen />;
});

const SOURCE_LABEL: Record<string, string> = {
  subtitle: '자막',
  'gemini-audio': '정확·AI',
  jimaku: '자막(jimaku)',
  asr: '음성인식',
  text: '텍스트',
};

export default function CustomSceneScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();

  const [backendUrl, setBackendUrl] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [showCfg, setShowCfg] = useState(false);
  const [health, setHealth] = useState<boolean | null>(null);

  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState(''); // 작품·화수 직접 입력 (가장 정확, 오타 LLM이 정규화)
  const [fileInput, setFileInput] = useState(''); // 첨부한 파일명 (jimaku 매칭용)
  const [fileUri, setFileUri] = useState(''); // 기기 내 파일 경로 (재생용, 업로드 안 함)
  const [frames, setFrames] = useState<string[]>([]); // 프레임 base64 (비전 식별)
  const [framing, setFraming] = useState(false);
  const [ident, setIdent] = useState<{ anilistId?: number; episode?: number | null; anime?: string } | null>(null);
  const [transcript, setTranscript] = useState('');
  const [accurate, setAccurate] = useState(true);
  const [context, setContext] = useState('');
  const [videoId, setVideoId] = useState<string | undefined>(undefined);
  const playerRef = useRef<YoutubeIframeRef | null>(null);
  const localRef = useRef<LocalVideoHandle>(null); // 기기 영상 제어 (첨부 파일)

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [source, setSource] = useState('');
  const [lines, setLines] = useState<Line[] | null>(null);
  const [inAppLines, setInAppLines] = useState<string[]>([]);
  const [meanings, setMeanings] = useState<Record<string, JishoEntry>>({});
  const [saved, setSaved] = useState<Set<string>>(new Set());

  const [page, setPage] = useState(0);
  const [showTrans, setShowTrans] = useState<Set<number>>(new Set());
  const [showJump, setShowJump] = useState(false);
  const pagerRef = useRef<FlatList<Line>>(null);

  // 구간별 점진 로딩 (긴 영상)
  const [duration, setDuration] = useState<number | null>(null);
  const [loadedUntil, setLoadedUntil] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    loadBackendUrl().then((u) => {
      setBackendUrl(u);
      if (!u) setShowCfg(false);
    });
    loadGeminiKey().then(setGeminiKey);
    return () => {
      Speech.stop();
    };
  }, []);

  async function prefetchMeanings(ls: Line[]) {
    const bases = [
      ...new Set(ls.flatMap((l) => l.tokens).filter((t) => t.content && !t.meaning).map((t) => t.base)),
    ].slice(0, 40);
    if (bases.length === 0) return;
    const entries = await Promise.all(bases.map((b) => lookupWord(b).then((r) => [b, r] as const)));
    const map: Record<string, JishoEntry> = {};
    for (const [b, r] of entries) if (r) map[b] = r;
    setMeanings((prev) => ({ ...prev, ...map }));
  }

  function resetResult() {
    setLines(null);
    setInAppLines([]);
    setError('');
    setSource('');
    setMeanings({});
    setSaved(new Set());
    setPage(0);
    setShowTrans(new Set());
    setShowJump(false);
    setDuration(null);
    setLoadedUntil(0);
    setNote('');
    setIdent(null);
  }

  async function loadMore() {
    if (!duration || loadedUntil >= duration || loadingMore) return;
    const start = loadedUntil;
    const end = Math.min(loadedUntil + SEG, duration);
    setLoadingMore(true);
    try {
      const res =
        titleInput.trim() || fileInput.trim()
          ? await analyzeByFilename(backendUrl, titleInput.trim() || fileInput.trim(), {
              geminiKey,
              context,
              start,
              end,
              anilistId: ident?.anilistId,
              episode: ident?.episode,
              anime: ident?.anime,
            })
          : await analyzeUrl(backendUrl, urlInput.trim(), { accurate, context, start, end });
      if (res.lines && res.lines.length) {
        const more = normLines(res.lines);
        setLines((prev) => [...(prev ?? []), ...more]);
        prefetchMeanings(more);
      }
      setLoadedUntil(end);
    } catch {
      // 실패해도 조용히 (다음 트리거 때 재시도)
    }
    setLoadingMore(false);
  }

  // 보는 동안 백그라운드로 계속 분석: 한 구간 끝나면 바로 다음 구간 (영상 끝까지 순차로 쭉)
  useEffect(() => {
    if (!lines || duration == null || loadedUntil >= duration || loadingMore) return;
    loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, duration, loadedUntil, loadingMore]);

  function showLines(ls: Line[]) {
    setLines(ls);
    setPage(0);
    prefetchMeanings(ls);
  }

  async function analyze() {
    const hasText = transcript.trim().length > 0;
    const hasUrl = urlInput.trim().length > 0;
    const hasFile = fileInput.trim().length > 0;
    const hasTitle = titleInput.trim().length > 0;
    setVideoId(parseVideoId(urlInput));
    resetResult();

    if (backendUrl) {
      if (!hasText && !hasUrl && !hasFile && !hasTitle) {
        setError('작품·화수 직접 입력 · 유튜브 링크 · 영상 파일 · 대사 중 하나를 입력해 주세요.');
        return;
      }
      setBusy(true);
      setStatus(
        hasTitle || hasFile
          ? '작품 식별 + jimaku 자막 분석 중…'
          : hasText
          ? '문장 분석 중…'
          : accurate
          ? 'Gemini 음성인식으로 분석 중… (오디오 받아 인식, 1분 내외)'
          : '영상에서 자막 분석 중… (수십 초)'
      );
      try {
        let res: BackendResult;
        if (hasTitle || hasFile) {
          // 작품·화수 직접 입력(가장 정확, 오타 정규화) 또는 첨부 파일명(+프레임 비전) → jimaku
          const idText = titleInput.trim() || fileInput.trim();
          res = await analyzeByFilename(backendUrl, idText, {
            geminiKey,
            context,
            images: hasTitle ? [] : frames, // 직접 입력하면 프레임 불필요
            start: 0,
            end: FIRST_SEG,
          });
        } else if (hasText) {
          res = await analyzeText(backendUrl, transcript, context);
        } else {
          res = await analyzeUrl(backendUrl, urlInput.trim(), { accurate, context, start: 0, end: FIRST_SEG });
        }
        setBusy(false);
        if (res.error) {
          setError(res.message ?? res.error);
          return;
        }
        if (!res.lines || res.lines.length === 0) {
          setError('분석 결과가 비어 있어요.');
          return;
        }
        setSource(res.source ?? '');
        if (res.anilistId) setIdent({ anilistId: res.anilistId, episode: res.episode ?? null, anime: res.anime });
        setNote(res.anime ? `🎬 ${res.anime} ${res.episode ?? ''}화 (jimaku 자막)` : res.note ?? '');
        showLines(normLines(res.lines));
        // 구간 점진 스트리밍 (유튜브 / 파일명-jimaku 둘 다 duration 있으면)
        const isSeg = !hasText;
        if (isSeg && res.duration) {
          setDuration(res.duration);
          setLoadedUntil(Math.min(FIRST_SEG, res.duration));
        }
      } catch {
        setBusy(false);
        setError('백엔드에 연결하지 못했어요. 서버 실행과 주소를 확인하세요.');
      }
      return;
    }

    if (!hasText) {
      setError('백엔드(PC 서버) 주소를 설정하면 링크만으로 분석돼요. 없으면 대사를 붙여넣어 주세요.');
      return;
    }
    setBusy(true);
    setStatus('일본어 사전 불러오는 중… (처음 한 번만)');
    setSource('text');
    setInAppLines(splitLines(transcript));
  }

  function onInAppTokens(result: Token[][]) {
    setBusy(false);
    const ls: Line[] = result.map((toks, i) => ({
      text: inAppLines[i],
      tokens: toks.map((t) => ({
        surface: t.surface,
        reading: kataToHira(t.reading),
        base: t.basic,
        content: isContentInApp(t),
      })),
    }));
    setInAppLines([]);
    showLines(ls);
  }

  function speak(text: string) {
    Speech.stop();
    Speech.speak(text, { language: 'ja-JP', rate: 0.95 });
  }

  async function saveToken(t: NormToken) {
    const entry: JishoEntry = meanings[t.base] ?? {
      word: t.base,
      reading: t.reading,
      meanings: [],
      partsOfSpeech: [],
    };
    await addUserCard(buildUserCard(entry, t.meaning ?? '', ''));
    setSaved((prev) => new Set(prev).add(t.base));
  }

  async function saveAll() {
    const uniq = new Map<string, NormToken>();
    lines?.flatMap((l) => l.tokens).filter((t) => t.content).forEach((t) => {
      if (!uniq.has(t.base)) uniq.set(t.base, t);
    });
    for (const t of uniq.values()) await saveToken(t);
  }

  async function pickFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'video/*', copyToCacheDirectory: false });
      if (res.canceled || !res.assets?.length) return;
      const a = res.assets[0];
      setFileInput(a.name); // 파일명 → jimaku (업로드 안 함)
      setFileUri(a.uri); // 기기 내 경로 (재생용)
      setUrlInput('');
      setTranscript('');
      setFrames([]);
      setIdent(null);
      // 프레임 추출 (백그라운드, 실패해도 파일명으로 식별 가능)
      setFraming(true);
      grabFrames(a.uri)
        .then(setFrames)
        .finally(() => setFraming(false));
    } catch {
      setError('파일을 여는 데 실패했어요.');
    }
  }

  async function verifyBackend() {
    await saveBackendUrl(backendUrl);
    await saveGeminiKey(geminiKey);
    setHealth(null);
    setHealth(await checkHealth(backendUrl));
  }

  function goPage(p: number) {
    if (!lines) return;
    const next = Math.max(0, Math.min(lines.length - 1, p));
    pagerRef.current?.scrollToOffset({ offset: next * width, animated: true });
    setPage(next);
  }

  async function seekBy(delta: number) {
    if (videoId) {
      const p = playerRef.current;
      if (!p) return;
      const t = await p.getCurrentTime();
      p.seekTo(Math.max(0, t + delta), true);
    } else if (fileUri) {
      localRef.current?.seekBy(delta);
    }
  }

  function seekTo(sec?: number | null) {
    if (sec == null) return;
    if (videoId) {
      playerRef.current?.seekTo(Math.max(0, sec), true);
    } else if (fileUri) {
      localRef.current?.seekTo(sec);
    }
  }

  function toggleTrans(i: number) {
    setShowTrans((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  // ── 결과: 영상 고정 + 문장 슬라이드 ──
  if (lines) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
        <Stack.Screen options={{ title: '원하는 장면으로 배우기' }} />

        {videoId || fileUri ? (
          <>
            <View style={styles.playerBox}>
              {videoId ? (
                <YoutubePlayer ref={playerRef} height={210} videoId={videoId} />
              ) : (
                <LocalVideo key={fileUri} uri={fileUri} ref={localRef} />
              )}
            </View>
            <View style={styles.seekRow}>
              <Pressable style={[styles.seekBtn, { backgroundColor: theme.backgroundElement }]} onPress={() => seekBy(-5)}>
                <Ionicons name="play-back" size={13} color={theme.text} />
                <ThemedText type="small">5초</ThemedText>
              </Pressable>
              <Pressable style={[styles.seekBtn, { backgroundColor: theme.backgroundElement }]} onPress={() => seekBy(-3)}>
                <Ionicons name="play-back" size={13} color={theme.text} />
                <ThemedText type="small">3초</ThemedText>
              </Pressable>
              <Pressable style={[styles.seekBtn, { backgroundColor: theme.backgroundElement }]} onPress={() => seekBy(3)}>
                <Ionicons name="play-forward" size={13} color={theme.text} />
                <ThemedText type="small">3초</ThemedText>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={[styles.noVideo, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" themeColor="textSecondary">
              영상 없이 분석했어요 (타임스탬프로 원본 영상에서 찾아보세요)
            </ThemedText>
          </View>
        )}

        {/* 진행 표시 */}
        <View style={styles.pagerHead}>
          {source !== '' && (
            <View style={styles.sourceBadge}>
              <ThemedText type="small" style={{ color: BRAND }}>
                {SOURCE_LABEL[source] ?? source}
              </ThemedText>
            </View>
          )}
          <Pressable style={styles.counterBtn} onPress={() => setShowJump(true)} hitSlop={6}>
            <ThemedText type="smallBold">
              문장 {page + 1} / {lines.length}
            </ThemedText>
            {duration != null && loadedUntil < duration && loadingMore ? (
              <ActivityIndicator size="small" color={BRAND} />
            ) : (
              <Ionicons name="list" size={15} color={BRAND} />
            )}
          </Pressable>
          <Pressable onPress={resetResult} hitSlop={6}>
            <ThemedText type="small" style={{ color: BRAND }}>
              새 분석
            </ThemedText>
          </Pressable>
        </View>

        {note !== '' && (
          <View style={[styles.noteBar, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" themeColor="textSecondary">
              {note}
            </ThemedText>
          </View>
        )}

        {/* 가로 슬라이드 (가상화 — 화면 근처만 렌더해서 빠름) */}
        <FlatList
          ref={pagerRef}
          data={lines}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, i) => String(i)}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          onEndReachedThreshold={1.2}
          onEndReached={() => loadMore()}
          style={styles.pager}
          renderItem={({ item: line, index: i }) => (
            <View style={{ width }}>
              <ScrollView contentContainerStyle={styles.pageContent}>
                {fmtTime(line.start) &&
                  (videoId || fileUri ? (
                    <Pressable style={styles.tsChip} onPress={() => seekTo(line.start)}>
                      <Ionicons name="play" size={12} color={BRAND} />
                      <ThemedText type="small" style={{ color: BRAND }}>
                        {fmtTime(line.start)} · 이 장면 보기
                      </ThemedText>
                    </Pressable>
                  ) : (
                    <View style={[styles.tsChip, { backgroundColor: theme.backgroundElement }]}>
                      <Ionicons name="time-outline" size={12} color={theme.textSecondary} />
                      <ThemedText type="small" themeColor="textSecondary">
                        {fmtTime(line.start)}
                      </ThemedText>
                    </View>
                  ))}
                <View style={styles.jpRow}>
                  <ThemedText style={styles.jp}>{line.text}</ThemedText>
                  <Pressable onPress={() => speak(line.text)} hitSlop={8} style={styles.speakBtn}>
                    <Ionicons name="volume-high" size={20} color={BRAND} />
                  </Pressable>
                </View>

                {line.translation ? (
                  showTrans.has(i) ? (
                    <Pressable
                      onPress={() => toggleTrans(i)}
                      style={[styles.transBox, { backgroundColor: theme.backgroundElement }]}>
                      <ThemedText type="small">{line.translation}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.transHide}>
                        한글 자막 숨기기 ▲
                      </ThemedText>
                    </Pressable>
                  ) : (
                    <Pressable onPress={() => toggleTrans(i)} style={styles.transToggle}>
                      <Ionicons name="language" size={14} color={BRAND} />
                      <ThemedText type="small" style={{ color: BRAND }}>
                        한글 자막 표시 ▼
                      </ThemedText>
                    </Pressable>
                  )
                ) : null}
                <View style={styles.wordWrap}>
                  {line.tokens.filter((t) => t.content).map((t, j) => {
                    const mean = t.meaning || meanings[t.base]?.meanings.slice(0, 2).join(', ');
                    const isSaved = saved.has(t.base);
                    return (
                      <View key={`${t.base}-${j}`} style={[styles.wordChip, { backgroundColor: theme.backgroundElement }]}>
                        <Pressable onPress={() => speak(t.reading || t.surface)} style={{ flex: 1 }}>
                          <ThemedText type="smallBold">
                            {t.surface}
                            <ThemedText type="small" themeColor="textSecondary">
                              {'  '}
                              {t.reading}
                            </ThemedText>
                          </ThemedText>
                          <ThemedText type="small" style={{ color: BRAND }}>
                            {mean ?? '뜻 불러오는 중…'}
                          </ThemedText>
                        </Pressable>
                        <Pressable onPress={() => saveToken(t)} hitSlop={6}>
                          <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={20} color={BRAND} />
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          )}
        />

        {/* 하단 네비 */}
        <View style={styles.navRow}>
          <Pressable
            style={[styles.navBtn, { backgroundColor: theme.backgroundElement }, page === 0 && styles.disabled]}
            disabled={page === 0}
            onPress={() => goPage(page - 1)}>
            <Ionicons name="chevron-back" size={18} color={theme.text} />
            <ThemedText type="smallBold">이전</ThemedText>
          </Pressable>
          {page < lines.length - 1 ? (
            <Pressable style={[styles.navBtn, { backgroundColor: BRAND }]} onPress={() => goPage(page + 1)}>
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                다음
              </ThemedText>
              <Ionicons name="chevron-forward" size={18} color="#fff" />
            </Pressable>
          ) : (
            <Pressable style={[styles.navBtn, { backgroundColor: BRAND }]} onPress={saveAll}>
              <Ionicons name="bookmarks" size={16} color="#fff" />
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                모든 단어 저장
              </ThemedText>
            </Pressable>
          )}
        </View>

        {/* 문장으로 이동 */}
        <Modal visible={showJump} animationType="slide" transparent onRequestClose={() => setShowJump(false)}>
          <Pressable style={styles.jumpBackdrop} onPress={() => setShowJump(false)}>
            <Pressable style={[styles.jumpSheet, { backgroundColor: theme.background }]} onPress={() => {}}>
              <View style={styles.jumpHead}>
                <ThemedText type="subtitle">문장으로 이동 ({lines.length})</ThemedText>
                <Pressable onPress={() => setShowJump(false)} hitSlop={8}>
                  <Ionicons name="close" size={22} color={theme.text} />
                </Pressable>
              </View>
              <FlatList
                data={lines}
                keyExtractor={(_, i) => `j${i}`}
                initialScrollIndex={Math.min(page, lines.length - 1)}
                getItemLayout={(_, i) => ({ length: 52, offset: 52 * i, index: i })}
                renderItem={({ item, index }) => (
                  <Pressable
                    style={[styles.jumpItem, index === page && { backgroundColor: theme.backgroundElement }]}
                    onPress={() => {
                      goPage(index);
                      setShowJump(false);
                    }}>
                    <ThemedText type="small" style={{ color: BRAND, width: 52 }}>
                      {fmtTime(item.start) ?? `#${index + 1}`}
                    </ThemedText>
                    <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                      {item.text}
                    </ThemedText>
                  </Pressable>
                )}
              />
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    );
  }

  // ── 입력 폼 ──
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      <Stack.Screen options={{ title: '원하는 장면으로 배우기' }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
          {/* 분석 서버 설정 */}
          <Pressable
            style={[styles.cfgHead, { backgroundColor: theme.backgroundElement }]}
            onPress={() => setShowCfg((v) => !v)}>
            <Ionicons name="server" size={16} color={backendUrl ? BRAND : theme.textSecondary} />
            <ThemedText type="small" style={{ flex: 1 }}>
              분석 서버 {backendUrl ? '· 연결됨' : '· 미설정 (인앱 분석)'}
            </ThemedText>
            <Ionicons name={showCfg ? 'chevron-up' : 'chevron-down'} size={16} color={theme.textSecondary} />
          </Pressable>
          {showCfg && (
            <View style={[styles.cfgBox, { backgroundColor: theme.backgroundElement }]}>
              <TextInput
                style={[styles.input, { color: theme.text, backgroundColor: theme.background }]}
                placeholder="http://192.168.0.12:8000"
                placeholderTextColor={theme.textSecondary}
                value={backendUrl}
                onChangeText={setBackendUrl}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <ThemedText type="small" themeColor="textSecondary">
                내 Gemini API 키 (선택) — 자막없는 영상 분석에 사용. 무료 발급: aistudio.google.com
              </ThemedText>
              <TextInput
                style={[styles.input, { color: theme.text, backgroundColor: theme.background }]}
                placeholder="AIza... (없으면 서버 기본 키 사용)"
                placeholderTextColor={theme.textSecondary}
                value={geminiKey}
                onChangeText={setGeminiKey}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
              />
              <Pressable style={styles.smallBtn} onPress={verifyBackend}>
                <ThemedText type="smallBold" style={{ color: '#fff' }}>
                  저장 & 연결 확인
                </ThemedText>
              </Pressable>
              {health !== null && (
                <ThemedText type="small" themeColor="textSecondary">
                  {health ? '✅ 서버 연결 OK' : '❌ 연결 실패 — 서버 실행/주소 확인'}
                </ThemedText>
              )}
            </View>
          )}

          {!busy && (
            <>
              <ThemedText type="small" themeColor="textSecondary">
                {backendUrl
                  ? '유튜브 링크만 넣으면 자막/음성을 분석해 단어로 풀어드려요. (대사를 직접 붙여넣어도 됩니다.)'
                  : '일본어 대사를 붙여넣으면 단어로 자동 분해해요. (PC 백엔드를 켜면 링크만으로도 가능)'}
              </ThemedText>
              <TextInput
                style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
                placeholder="유튜브 링크"
                placeholderTextColor={theme.textSecondary}
                value={urlInput}
                onChangeText={setUrlInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TextInput
                style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
                placeholder="또는 작품·화수 직접 입력 (가장 정확) — 예: 봇치 1화"
                placeholderTextColor={theme.textSecondary}
                value={titleInput}
                onChangeText={setTitleInput}
                autoCapitalize="none"
              />
              {!!titleInput.trim() && (
                <ThemedText type="small" themeColor="textSecondary">
                  오타·약칭 OK — AI가 정규화해 jimaku 자막을 찾아요 (예: 진격거→진격의 거인).
                </ThemedText>
              )}
              {/* 또는 내 기기에서 영상 파일 첨부 (파일명으로 jimaku 자막 — 업로드 안 함) */}
              <View style={styles.fileSection}>
                <Pressable
                  style={[styles.fileLoadBtn, { backgroundColor: theme.backgroundElement }]}
                  onPress={pickFile}>
                  <Ionicons name="attach" size={18} color={BRAND} />
                  <ThemedText type="small" style={{ flex: 1 }} numberOfLines={1}>
                    {fileInput ? `📎 ${fileInput}` : '또는 내 영상 파일 첨부 (자막 없는 애니)'}
                  </ThemedText>
                  {fileInput ? (
                    <Pressable
                      onPress={() => {
                        setFileInput('');
                        setFileUri('');
                      }}
                      hitSlop={8}>
                      <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
                    </Pressable>
                  ) : (
                    <Ionicons name="chevron-forward" size={15} color={theme.textSecondary} />
                  )}
                </Pressable>
                {fileInput ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {framing
                      ? '🖼️ 프레임 분석 준비 중…'
                      : frames.length > 0
                      ? `🖼️ 프레임 ${frames.length}장으로 작품 자동인식 + 파일명. (화수는 이름에 있어야 정확)`
                      : '파일명으로 작품·화수 식별 (프레임 추출 안 됨 — 이름에 작품·화수 넣어주세요).'}
                    {' '}업로드 안 함.
                  </ThemedText>
                ) : null}
              </View>
              <TextInput
                style={[styles.textarea, { color: theme.text, backgroundColor: theme.backgroundElement }]}
                placeholder={'또는 일본어 대사 붙여넣기\n줄바꿈/。 으로 문장 구분'}
                placeholderTextColor={theme.textSecondary}
                value={transcript}
                onChangeText={setTranscript}
                multiline
                textAlignVertical="top"
              />

              {/* 정확 모드 (Gemini 음성인식) */}
              <Pressable
                style={[styles.checkRow, { backgroundColor: theme.backgroundElement }]}
                onPress={() => setAccurate((v) => !v)}>
                <Ionicons name={accurate ? 'checkbox' : 'square-outline'} size={22} color={BRAND} />
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold">🎯 정확 모드 (자막 없을 때 AI 받아쓰기)</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    자막 있는 영상은 자막을 먼저 써요(가장 정확). 자막 없는 애니만 AI로 받아써요.
                  </ThemedText>
                </View>
              </Pressable>
              <TextInput
                style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
                placeholder="맥락 힌트 (선택) 예: 봇치 더 락 · ジミヘン은 강아지 이름"
                placeholderTextColor={theme.textSecondary}
                value={context}
                onChangeText={setContext}
                autoCapitalize="none"
              />

              <Pressable
                style={[
                  styles.primaryBtn,
                  !urlInput.trim() && !transcript.trim() && !fileInput.trim() && !titleInput.trim() && styles.disabled,
                ]}
                disabled={!urlInput.trim() && !transcript.trim() && !fileInput.trim() && !titleInput.trim()}
                onPress={analyze}>
                <Ionicons name="sparkles" size={18} color="#fff" />
                <ThemedText type="smallBold" style={{ color: '#fff' }}>
                  {backendUrl && !transcript.trim() ? '링크 자동 분석' : '단어로 분해하기'}
                </ThemedText>
              </Pressable>
            </>
          )}

          {busy && (
            <View style={styles.loading}>
              <ActivityIndicator color={BRAND} />
              <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
                {status}
              </ThemedText>
              {inAppLines.length > 0 && (
                <JpTokenizer
                  lines={inAppLines}
                  onResult={onInAppTokens}
                  onError={(m) => {
                    setBusy(false);
                    setInAppLines([]);
                    setError(m);
                  }}
                  onStatus={(s) => setStatus(s === 'tokenize' ? '문장 분석 중…' : '일본어 사전 불러오는 중…')}
                />
              )}
            </View>
          )}

          {error !== '' && (
            <View style={[styles.errorBox, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" themeColor="textSecondary">
                {error}
              </ThemedText>
              <Pressable style={styles.smallBtn} onPress={resetResult}>
                <ThemedText type="smallBold" style={{ color: '#fff' }}>
                  다시
                </ThemedText>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { textAlign: 'center' },
  formContent: { padding: Spacing.three, gap: Spacing.three },
  cfgHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
  cfgBox: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two, marginTop: -Spacing.two },
  input: { borderRadius: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, fontSize: 15 },
  fileSection: { gap: Spacing.two },
  fileLoadBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
  fileList: { borderRadius: Spacing.three, overflow: 'hidden' },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  textarea: { borderRadius: Spacing.three, padding: Spacing.three, fontSize: 15, minHeight: 120 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    backgroundColor: BRAND,
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
  disabled: { opacity: 0.5 },
  loading: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  errorBox: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two, alignItems: 'flex-start' },

  // 결과(영상 고정 + 슬라이드)
  playerBox: { backgroundColor: '#000' },
  localVideo: { width: '100%', height: 210 },
  seekRow: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  seekBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two - 2,
    borderRadius: 999,
  },
  tsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(227,71,122,0.12)',
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
    borderRadius: 999,
  },
  transToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 2 },
  transBox: { padding: Spacing.three, borderRadius: Spacing.three, gap: 2 },
  transHide: { alignSelf: 'flex-end' },
  noVideo: { alignItems: 'center', paddingVertical: Spacing.three, margin: Spacing.three, borderRadius: Spacing.three },
  pagerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  sourceBadge: { backgroundColor: 'rgba(227,71,122,0.12)', paddingHorizontal: Spacing.two, paddingVertical: 3, borderRadius: 999 },
  pager: { flex: 1 },
  pageContent: { padding: Spacing.three, gap: Spacing.three },
  jpRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  jp: { flex: 1, fontSize: 24, fontWeight: '700', lineHeight: 32 },
  speakBtn: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(227,71,122,0.12)',
  },
  wordWrap: { gap: Spacing.two },
  wordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  counterBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  noteBar: { marginHorizontal: Spacing.three, padding: Spacing.two, borderRadius: Spacing.two },
  jumpBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  jumpSheet: { maxHeight: '70%', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: Spacing.three },
  jumpHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
  },
  jumpItem: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  navRow: { flexDirection: 'row', gap: Spacing.two, padding: Spacing.three },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
  smallBtn: { backgroundColor: BRAND, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: 999, alignSelf: 'flex-start' },
});
