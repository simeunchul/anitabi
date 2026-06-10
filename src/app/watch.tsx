import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import YoutubePlayer, { PLAYER_STATES, type YoutubeIframeRef } from 'react-native-youtube-iframe';

import { ThemedText } from '@/components/themed-text';
import type { Flashcard } from '@/data/vocab';
import { FLAGS } from '@/lib/flags';
import { lookupWord, type JishoEntry } from '@/lib/jisho';
import { addUserCard, buildUserCard } from '@/lib/userCards';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';

function parseVideoId(input: string): string | null {
  const s = input.trim();
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  return null;
}

function fmt(t: number | null): string {
  if (t == null) return '--:--';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function WatchScreen() {
  const theme = useTheme();

  const [urlInput, setUrlInput] = useState('');
  const [videoId, setVideoId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const playerRef = useRef<YoutubeIframeRef | null>(null);

  // 구간 반복
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [looping, setLooping] = useState(false);

  // 단어 조회/저장
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [entry, setEntry] = useState<JishoEntry | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [memo, setMemo] = useState('');
  const [context, setContext] = useState('');
  const [saved, setSaved] = useState<Flashcard[]>([]);

  useEffect(() => {
    if (!looping || loopA == null || loopB == null || loopB <= loopA) return;
    const iv = setInterval(async () => {
      const p = playerRef.current;
      if (!p) return;
      const t = await p.getCurrentTime();
      if (t >= loopB) p.seekTo(loopA, true);
    }, 400);
    return () => clearInterval(iv);
  }, [looping, loopA, loopB]);

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  if (!FLAGS.watchAndStudy) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: '보며 공부' }} />
        <ThemedText type="subtitle">현재 비활성화된 기능이에요</ThemedText>
      </SafeAreaView>
    );
  }

  async function seekBy(delta: number) {
    const p = playerRef.current;
    if (!p) return;
    const t = await p.getCurrentTime();
    p.seekTo(Math.max(0, t + delta), true);
  }

  async function markLoop(which: 'A' | 'B') {
    const p = playerRef.current;
    if (!p) return;
    const t = await p.getCurrentTime();
    if (which === 'A') setLoopA(t);
    else setLoopB(t);
  }

  function loadVideo() {
    const id = parseVideoId(urlInput);
    if (id) {
      setVideoId(id);
      setLoopA(null);
      setLoopB(null);
      setLooping(false);
    }
  }

  async function onSearch() {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setNotFound(false);
    setEntry(null);
    const r = await lookupWord(q);
    setSearching(false);
    if (r) setEntry(r);
    else setNotFound(true);
  }

  async function onSave() {
    if (!entry) return;
    const card = buildUserCard(entry, memo, context);
    const next = await addUserCard(card);
    setSaved(next.filter((c) => c.deck === '내 단어'));
    setEntry(null);
    setQuery('');
    setMemo('');
    setContext('');
  }

  function speak(text: string) {
    Speech.stop();
    Speech.speak(text, { language: 'ja-JP', rate: 0.95 });
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      <Stack.Screen options={{ title: '보며 공부' }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* 영상 불러오기 */}
          <View style={[styles.urlRow, { backgroundColor: theme.backgroundElement }]}>
            <TextInput
              style={[styles.urlInput, { color: theme.text }]}
              placeholder="유튜브 링크 붙여넣기"
              placeholderTextColor={theme.textSecondary}
              value={urlInput}
              onChangeText={setUrlInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable style={styles.loadBtn} onPress={loadVideo}>
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                불러오기
              </ThemedText>
            </Pressable>
          </View>

          {videoId ? (
            <>
              <View style={styles.playerBox}>
                <YoutubePlayer
                  ref={playerRef}
                  height={210}
                  play={playing}
                  videoId={videoId}
                  playbackRate={rate}
                  onChangeState={(s: PLAYER_STATES) => {
                    if (s === PLAYER_STATES.PLAYING) setPlaying(true);
                    else if (s === PLAYER_STATES.PAUSED || s === PLAYER_STATES.ENDED)
                      setPlaying(false);
                  }}
                />
              </View>

              {/* 재생 컨트롤 */}
              <View style={styles.controls}>
                <CtrlBtn icon="play-back" label="10초" onPress={() => seekBy(-10)} theme={theme} />
                <Pressable
                  style={styles.playBtn}
                  onPress={() => setPlaying((p) => !p)}>
                  <Ionicons name={playing ? 'pause' : 'play'} size={26} color="#fff" />
                </Pressable>
                <CtrlBtn icon="play-forward" label="10초" onPress={() => seekBy(10)} theme={theme} />
                <Pressable
                  style={[styles.rateBtn, { backgroundColor: theme.backgroundElement }]}
                  onPress={() => setRate((r) => (r === 1 ? 0.75 : r === 0.75 ? 0.5 : 1))}>
                  <ThemedText type="smallBold" style={{ color: BRAND }}>
                    {rate}x
                  </ThemedText>
                </Pressable>
              </View>

              {/* 구간 반복 */}
              <View style={[styles.loopRow, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" themeColor="textSecondary">
                  구간 반복
                </ThemedText>
                <Pressable style={styles.loopMark} onPress={() => markLoop('A')}>
                  <ThemedText type="small" style={{ color: BRAND }}>
                    A {fmt(loopA)}
                  </ThemedText>
                </Pressable>
                <Pressable style={styles.loopMark} onPress={() => markLoop('B')}>
                  <ThemedText type="small" style={{ color: BRAND }}>
                    B {fmt(loopB)}
                  </ThemedText>
                </Pressable>
                <Pressable
                  style={[
                    styles.loopToggle,
                    { backgroundColor: looping ? BRAND : 'transparent', borderColor: BRAND },
                  ]}
                  onPress={() => setLooping((l) => !l)}>
                  <Ionicons
                    name="repeat"
                    size={16}
                    color={looping ? '#fff' : BRAND}
                  />
                  <ThemedText type="small" style={{ color: looping ? '#fff' : BRAND }}>
                    {looping ? '반복중' : '반복'}
                  </ThemedText>
                </Pressable>
              </View>

              {/* 단어 조회/저장 */}
              <ThemedText type="smallBold" style={styles.sectionLabel}>
                모르는 단어 찾기
              </ThemedText>
              <View style={[styles.lookupRow, { backgroundColor: theme.backgroundElement }]}>
                <TextInput
                  style={[styles.lookupInput, { color: theme.text }]}
                  placeholder="일본어 단어 (예: 勉強)"
                  placeholderTextColor={theme.textSecondary}
                  value={query}
                  onChangeText={setQuery}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={onSearch}
                />
                <Pressable style={styles.loadBtn} onPress={onSearch}>
                  {searching ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Ionicons name="search" size={18} color="#fff" />
                  )}
                </Pressable>
              </View>

              {notFound && (
                <ThemedText type="small" themeColor="textSecondary">
                  결과가 없어요. 사전형(기본형)으로 검색해 보세요.
                </ThemedText>
              )}

              {entry && (
                <View style={[styles.resultCard, { backgroundColor: theme.backgroundElement }]}>
                  <View style={styles.resultTop}>
                    <View style={{ flex: 1 }}>
                      <ThemedText style={styles.resultWord}>{entry.word}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {entry.reading}
                        {entry.jlpt ? ` · ${entry.jlpt}` : ''}
                      </ThemedText>
                    </View>
                    <Pressable
                      style={styles.speakBtn}
                      onPress={() => speak(entry.reading || entry.word)}
                      hitSlop={8}>
                      <Ionicons name="volume-high" size={20} color={BRAND} />
                    </Pressable>
                  </View>
                  <ThemedText type="small">{entry.meanings.join(', ') || '뜻 없음'}</ThemedText>

                  <TextInput
                    style={[styles.memoInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
                    placeholder="한국어 뜻 메모 (선택)"
                    placeholderTextColor={theme.textSecondary}
                    value={memo}
                    onChangeText={setMemo}
                  />
                  <TextInput
                    style={[styles.memoInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
                    placeholder="들린 문장/맥락 (선택)"
                    placeholderTextColor={theme.textSecondary}
                    value={context}
                    onChangeText={setContext}
                  />
                  <Pressable style={styles.saveBtn} onPress={onSave}>
                    <Ionicons name="bookmark" size={16} color="#fff" />
                    <ThemedText type="smallBold" style={{ color: '#fff' }}>
                      단어장에 저장
                    </ThemedText>
                  </Pressable>
                </View>
              )}

              {saved.length > 0 && (
                <>
                  <ThemedText type="smallBold" style={styles.sectionLabel}>
                    이번에 저장한 단어 {saved.length}개
                  </ThemedText>
                  {saved.map((c) => (
                    <View key={c.id} style={[styles.savedItem, { backgroundColor: theme.backgroundElement }]}>
                      <ThemedText type="smallBold">{c.term}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {c.reading} · {c.meaning}
                      </ThemedText>
                    </View>
                  ))}
                  <ThemedText type="small" themeColor="textSecondary" style={styles.tip}>
                    저장한 단어는 일본어 탭의 '단어 복습'에서 간격 반복으로 다시 만나요.
                  </ThemedText>
                </>
              )}
            </>
          ) : (
            <View style={styles.empty}>
              <ThemedText style={styles.emptyEmoji}>📺</ThemedText>
              <ThemedText type="subtitle" style={styles.center}>
                애니 보며 공부하기
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
                유튜브에서 보던 클립의 링크를 붙여넣으면{'\n'}−10초 되감기·구간 반복·단어 저장을 쓸 수 있어요.
              </ThemedText>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function CtrlBtn({
  icon,
  label,
  onPress,
  theme,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <Pressable style={[styles.ctrlBtn, { backgroundColor: theme.backgroundElement }]} onPress={onPress}>
      <Ionicons name={icon} size={18} color={theme.text} />
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', textAlign: 'center' },
  content: { padding: Spacing.three, gap: Spacing.two },
  urlRow: { flexDirection: 'row', alignItems: 'center', borderRadius: Spacing.three, paddingLeft: Spacing.three, gap: Spacing.two },
  urlInput: { flex: 1, paddingVertical: Spacing.three, fontSize: 15 },
  loadBtn: {
    backgroundColor: BRAND,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 52,
  },
  playerBox: { borderRadius: Spacing.three, overflow: 'hidden', backgroundColor: '#000' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  ctrlBtn: { alignItems: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: Spacing.three, minWidth: 64 },
  playBtn: { width: 56, height: 56, borderRadius: 999, backgroundColor: BRAND, alignItems: 'center', justifyContent: 'center' },
  rateBtn: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: Spacing.three },
  loopRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.two, borderRadius: Spacing.three },
  loopMark: { paddingHorizontal: Spacing.two, paddingVertical: 4, borderRadius: Spacing.two, backgroundColor: 'rgba(227,71,122,0.12)' },
  loopToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto', paddingHorizontal: Spacing.three, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  sectionLabel: { marginTop: Spacing.two },
  lookupRow: { flexDirection: 'row', alignItems: 'center', borderRadius: Spacing.three, paddingLeft: Spacing.three, gap: Spacing.two },
  lookupInput: { flex: 1, paddingVertical: Spacing.three, fontSize: 15 },
  resultCard: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  resultTop: { flexDirection: 'row', alignItems: 'center' },
  resultWord: { fontSize: 26, fontWeight: '700', lineHeight: 32 },
  speakBtn: { width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(227,71,122,0.12)' },
  memoInput: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 14 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two, backgroundColor: BRAND, paddingVertical: Spacing.three, borderRadius: 999, marginTop: 2 },
  savedItem: { padding: Spacing.three, borderRadius: Spacing.three, gap: 1 },
  tip: { marginTop: Spacing.one },
  empty: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.six },
  emptyEmoji: { fontSize: 56 },
});
