import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import YoutubePlayer from 'react-native-youtube-iframe';

import { ThemedText } from '@/components/themed-text';
import { getSceneById, sceneCardIds, sceneWords } from '@/data/scenes';
import { loadStates, saveStates, seedCards } from '@/lib/srs';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';

export default function SceneScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const scene = id ? getSceneById(id) : undefined;

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [playing, setPlaying] = useState(false);
  const [currentLine, setCurrentLine] = useState(-1);
  const [lineIndex, setLineIndex] = useState(0);
  const [videoId] = useState<string | undefined>(scene?.youtubeId);
  const playToken = useRef(0);

  useEffect(() => {
    return () => {
      playToken.current++;
      Speech.stop();
    };
  }, []);

  if (!scene) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: '장면 학습' }} />
        <ThemedText type="subtitle">장면을 찾을 수 없어요</ThemedText>
      </View>
    );
  }

  function stopPlay() {
    playToken.current++;
    Speech.stop();
    setPlaying(false);
    setCurrentLine(-1);
  }

  function speakOne(text: string) {
    Speech.stop();
    Speech.speak(text, { language: 'ja-JP', rate: 0.95 });
  }

  function playAll() {
    if (!scene) return;
    const token = ++playToken.current;
    setPlaying(true);
    const run = (i: number) => {
      if (token !== playToken.current) return;
      if (i >= scene.lines.length) {
        setPlaying(false);
        setCurrentLine(-1);
        return;
      }
      setCurrentLine(i);
      // 한자 오독 방지를 위해 읽기(가나)를 재생
      Speech.speak(scene.lines[i].reading, {
        language: 'ja-JP',
        rate: 0.92,
        onDone: () => {
          if (token === playToken.current) run(i + 1);
        },
      });
    };
    run(0);
  }

  function goStep(n: 0 | 1 | 2) {
    stopPlay();
    setLineIndex(0);
    setStep(n);
  }

  function openSearch() {
    const q = scene?.youtubeSearch ?? `${scene?.animeJa} シーン`;
    Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`);
  }

  async function finish() {
    stopPlay();
    if (scene) {
      const s = await loadStates();
      await saveStates(seedCards(s, sceneCardIds(scene), Date.now()));
    }
    router.back();
  }

  const words = sceneWords(scene);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      <Stack.Screen options={{ title: scene.title }} />

      <View style={styles.steps}>
        <StepDot n={1} label="듣기" active={step === 0} done={step > 0} />
        <View style={[styles.stepBar, { backgroundColor: theme.backgroundElement }]} />
        <StepDot n={2} label="분해" active={step === 1} done={step > 1} />
        <View style={[styles.stepBar, { backgroundColor: theme.backgroundElement }]} />
        <StepDot n={3} label="복습" active={step === 2} done={false} />
      </View>

      <View style={styles.sceneTag}>
        <ThemedText type="small" style={{ color: BRAND }}>
          {scene.emoji} {scene.anime} · {scene.level}
        </ThemedText>
      </View>

      {/* STEP 0 — 자막 없이 듣기 */}
      {step === 0 && (
        <ScrollView contentContainerStyle={styles.body}>
          {videoId ? (
            <>
              <View style={styles.playerBox}>
                <YoutubePlayer height={200} videoId={videoId} />
              </View>
              <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
                🎧 먼저 자막 없이 들어보세요
              </ThemedText>
            </>
          ) : (
            <>
              <ThemedText style={styles.bigEmoji}>🎧</ThemedText>
              <ThemedText type="subtitle" style={styles.center}>
                먼저 자막 없이 들어보세요
              </ThemedText>
              <Pressable
                style={[styles.playCircle, playing && { backgroundColor: '#b8365f' }]}
                onPress={() => (playing ? stopPlay() : playAll())}>
                <Ionicons name={playing ? 'stop' : 'play'} size={36} color="#fff" />
              </Pressable>
              <ThemedText type="small" themeColor="textSecondary">
                {playing ? `재생 중… (${currentLine + 1}/${scene.lines.length})` : '음성으로 전체 재생'}
              </ThemedText>

              <Pressable onPress={openSearch}>
                <ThemedText type="small" style={{ color: BRAND }}>
                  🔎 유튜브에서 이 장면 보기
                </ThemedText>
              </Pressable>
            </>
          )}

          <Pressable style={styles.primaryBtn} onPress={() => goStep(1)}>
            <ThemedText type="smallBold" style={styles.primaryText}>
              문장별로 배우기 →
            </ThemedText>
          </Pressable>
        </ScrollView>
      )}

      {/* STEP 1 — 문장별 분해 */}
      {step === 1 && (
        <View style={styles.breakdownBody}>
          <ThemedText type="small" themeColor="textSecondary">
            문장 {lineIndex + 1} / {scene.lines.length}
          </ThemedText>

          <ScrollView
            style={styles.lineScroll}
            contentContainerStyle={[styles.lineCard, { backgroundColor: theme.backgroundElement }]}>
            <View style={styles.jpRow}>
              <ThemedText style={styles.jp}>{scene.lines[lineIndex].jp}</ThemedText>
              <Pressable
                onPress={() => speakOne(scene.lines[lineIndex].reading)}
                hitSlop={8}
                style={styles.speakBtn}>
                <Ionicons name="volume-high" size={20} color={BRAND} />
              </Pressable>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {scene.lines[lineIndex].reading}
            </ThemedText>
            <ThemedText type="smallBold" style={{ color: BRAND, marginTop: 4 }}>
              {scene.lines[lineIndex].ko}
            </ThemedText>

            <ThemedText type="small" themeColor="textSecondary" style={styles.wordLabel}>
              단어 (탭하면 발음)
            </ThemedText>
            <View style={styles.wordWrap}>
              {scene.lines[lineIndex].words.map((w) => (
                <Pressable
                  key={w.term}
                  onPress={() => speakOne(w.reading)}
                  style={[styles.wordChip, { backgroundColor: theme.background }]}>
                  <ThemedText type="smallBold">{w.term}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {w.reading} · {w.meaning}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            {scene.lines[lineIndex].grammar && (
              <View style={[styles.grammarBox, { borderColor: BRAND }]}>
                <ThemedText type="small" style={{ color: BRAND }}>
                  📘 문법
                </ThemedText>
                <ThemedText type="small">{scene.lines[lineIndex].grammar}</ThemedText>
              </View>
            )}
          </ScrollView>

          <View style={styles.navRow}>
            <Pressable
              style={[
                styles.navBtn,
                { backgroundColor: theme.backgroundElement },
                lineIndex === 0 && styles.navDisabled,
              ]}
              disabled={lineIndex === 0}
              onPress={() => setLineIndex((i) => Math.max(0, i - 1))}>
              <Ionicons name="chevron-back" size={18} color={theme.text} />
              <ThemedText type="smallBold">이전</ThemedText>
            </Pressable>
            {lineIndex < scene.lines.length - 1 ? (
              <Pressable
                style={[styles.navBtn, { backgroundColor: BRAND }]}
                onPress={() => setLineIndex((i) => i + 1)}>
                <ThemedText type="smallBold" style={{ color: '#fff' }}>
                  다음
                </ThemedText>
                <Ionicons name="chevron-forward" size={18} color="#fff" />
              </Pressable>
            ) : (
              <Pressable style={[styles.navBtn, { backgroundColor: BRAND }]} onPress={() => goStep(2)}>
                <ThemedText type="smallBold" style={{ color: '#fff' }}>
                  다시 듣기 →
                </ThemedText>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* STEP 2 — 다시 듣기 + 단어 정리 */}
      {step === 2 && (
        <ScrollView contentContainerStyle={styles.reviewBody}>
          <ThemedText type="subtitle" style={styles.center}>
            이제 자막과 함께 다시!
          </ThemedText>

          {videoId ? (
            <View style={styles.playerBox}>
              <YoutubePlayer height={200} videoId={videoId} />
            </View>
          ) : (
            <Pressable
              style={[styles.playPill, playing && { backgroundColor: '#b8365f' }]}
              onPress={() => (playing ? stopPlay() : playAll())}>
              <Ionicons name={playing ? 'stop' : 'play'} size={18} color="#fff" />
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                {playing ? '정지' : '음성 재생'}
              </ThemedText>
            </Pressable>
          )}

          {/* 전체 스크립트 */}
          {scene.lines.map((l, i) => (
            <View
              key={i}
              style={[
                styles.subLine,
                { backgroundColor: currentLine === i ? 'rgba(227,71,122,0.15)' : theme.backgroundElement },
              ]}>
              <ThemedText type="smallBold">{l.jp}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {l.reading}
              </ThemedText>
              <ThemedText type="small" style={{ color: BRAND }}>
                {l.ko}
              </ThemedText>
            </View>
          ))}

          {/* 단어 정리 카드 */}
          <ThemedText type="smallBold" style={styles.vocabTitle}>
            🗂️ 이 장면 단어 {words.length}개
          </ThemedText>
          <View style={[styles.vocabCard, { backgroundColor: theme.backgroundElement }]}>
            {words.map((w) => (
              <Pressable key={w.term} style={styles.vocabRow} onPress={() => speakOne(w.reading)}>
                <ThemedText type="smallBold" style={styles.vocabTerm}>
                  {w.term}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={styles.vocabReading}>
                  {w.reading}
                </ThemedText>
                <ThemedText type="small" style={styles.vocabMeaning}>
                  {w.meaning}
                </ThemedText>
                <Ionicons name="volume-medium" size={16} color={BRAND} />
              </Pressable>
            ))}
          </View>

          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            위 단어들이 복습 단어장에 추가돼요.
          </ThemedText>
          <Pressable style={styles.primaryBtn} onPress={finish}>
            <Ionicons name="checkmark" size={18} color="#fff" />
            <ThemedText type="smallBold" style={styles.primaryText}>
              학습 완료
            </ThemedText>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function StepDot({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
  const theme = useTheme();
  const bg = active || done ? BRAND : theme.backgroundElement;
  return (
    <View style={styles.stepDotWrap}>
      <View style={[styles.stepDot, { backgroundColor: bg }]}>
        {done ? (
          <Ionicons name="checkmark" size={14} color="#fff" />
        ) : (
          <ThemedText style={[styles.stepNum, { color: active ? '#fff' : theme.textSecondary }]}>
            {n}
          </ThemedText>
        )}
      </View>
      <ThemedText type="small" themeColor={active ? 'text' : 'textSecondary'}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: Spacing.four, gap: Spacing.three },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  center: { textAlign: 'center' },
  steps: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.two },
  stepDotWrap: { alignItems: 'center', gap: 2 },
  stepDot: { width: 30, height: 30, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontWeight: '700', fontSize: 14 },
  stepBar: { width: 28, height: 2, marginBottom: 16 },
  sceneTag: { alignItems: 'center' },
  body: { flexGrow: 1, alignItems: 'center', gap: Spacing.three },
  breakdownBody: { flex: 1, gap: Spacing.two },
  reviewBody: { gap: Spacing.two, paddingBottom: Spacing.four },
  bigEmoji: { fontSize: 56, marginTop: Spacing.three },
  playerBox: { alignSelf: 'stretch', borderRadius: Spacing.three, overflow: 'hidden', backgroundColor: '#000' },
  playCircle: {
    width: 96,
    height: 96,
    borderRadius: 999,
    backgroundColor: BRAND,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.three,
  },
  attachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    borderRadius: Spacing.three,
    paddingLeft: Spacing.three,
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  attachInput: { flex: 1, paddingVertical: Spacing.three, fontSize: 14 },
  attachBtn: {
    backgroundColor: BRAND,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  primaryBtn: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    alignSelf: 'stretch',
    backgroundColor: BRAND,
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
  primaryText: { color: '#fff', fontSize: 16 },
  lineScroll: { alignSelf: 'stretch', flex: 1 },
  lineCard: { padding: Spacing.four, borderRadius: Spacing.four, gap: 4 },
  jpRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  jp: { fontSize: 28, fontWeight: '700', lineHeight: 36, flex: 1 },
  speakBtn: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(227,71,122,0.12)',
  },
  wordLabel: { marginTop: Spacing.three },
  wordWrap: { gap: Spacing.two, marginTop: 4 },
  wordChip: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: Spacing.three, gap: 1 },
  grammarBox: {
    marginTop: Spacing.three,
    borderLeftWidth: 3,
    paddingLeft: Spacing.three,
    paddingVertical: Spacing.two,
    gap: 2,
  },
  navRow: { flexDirection: 'row', gap: Spacing.two, alignSelf: 'stretch', marginTop: 'auto' },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
  navDisabled: { opacity: 0.4 },
  playPill: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: BRAND,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: 999,
  },
  subLine: { padding: Spacing.three, borderRadius: Spacing.three, gap: 1 },
  vocabTitle: { marginTop: Spacing.three },
  vocabCard: { borderRadius: Spacing.three, padding: Spacing.two },
  vocabRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two, paddingHorizontal: Spacing.two },
  vocabTerm: { minWidth: 64 },
  vocabReading: { width: 78 },
  vocabMeaning: { flex: 1 },
});
