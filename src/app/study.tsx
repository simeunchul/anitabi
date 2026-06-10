import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ALL_CARDS } from '@/data/cards';
import { type Flashcard } from '@/data/vocab';
import { loadUserCards } from '@/lib/userCards';
import {
  applyRating,
  buildSession,
  loadStates,
  saveStates,
  type Rating,
  type States,
} from '@/lib/srs';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';

export default function StudyScreen() {
  const theme = useTheme();
  const router = useRouter();
  const statesRef = useRef<States>({});
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState<Flashcard[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);

  useEffect(() => {
    let alive = true;
    Promise.all([loadStates(), loadUserCards()]).then(([s, userCards]) => {
      if (!alive) return;
      statesRef.current = s;
      // 사용자가 저장한 단어를 우선해 복습 풀에 합침 (term 중복 제거)
      const seen = new Set<string>();
      const pool: Flashcard[] = [];
      for (const c of [...userCards, ...ALL_CARDS]) {
        if (seen.has(c.term)) continue;
        seen.add(c.term);
        pool.push(c);
      }
      setQueue(buildSession(pool, s, Date.now()));
      setLoading(false);
    });
    return () => {
      alive = false;
      Speech.stop();
    };
  }, []);

  const current = queue[0];

  function speak(text: string) {
    Speech.stop();
    Speech.speak(text, { language: 'ja-JP', rate: 0.95 });
  }

  function reveal() {
    setFlipped(true);
    if (current) speak(current.reading || current.term);
  }

  function rate(rating: Rating) {
    if (!current) return;
    const next = applyRating(statesRef.current[current.id], rating, Date.now());
    statesRef.current = { ...statesRef.current, [current.id]: next };
    saveStates(statesRef.current);

    const rest = queue.slice(1);
    if (rating === 'again') rest.push(current); // 모름은 세션 끝에 다시
    setDone((d) => d + 1);
    setQueue(rest);
    setFlipped(false);
  }

  // 로딩
  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: '학습' }} />
        <ActivityIndicator color={BRAND} />
      </View>
    );
  }

  // 세션 완료 / 빈 세션
  if (!current) {
    const allDone = done > 0;
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: theme.background }]} edges={['bottom']}>
        <Stack.Screen options={{ title: '학습' }} />
        <ThemedText style={styles.bigEmoji}>{allDone ? '🎉' : '☕'}</ThemedText>
        <ThemedText type="subtitle">{allDone ? '학습 완료!' : '복습할 카드가 없어요'}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
          {allDone
            ? `오늘 ${done}장을 학습했어요. 내일 또 만나요!`
            : '예정된 복습이 없어요. 잠시 후 다시 와보세요.'}
        </ThemedText>
        <Pressable style={styles.primaryBtn} onPress={() => router.back()}>
          <ThemedText type="smallBold" style={{ color: '#fff' }}>
            돌아가기
          </ThemedText>
        </Pressable>
      </SafeAreaView>
    );
  }

  const total = done + queue.length;
  const progress = total > 0 ? done / total : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      <Stack.Screen options={{ title: '학습' }} />

      {/* 진행 바 */}
      <View style={styles.progressWrap}>
        <View style={[styles.progressTrack, { backgroundColor: theme.backgroundElement }]}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {done} / {total}
        </ThemedText>
      </View>

      {/* 카드 */}
      <Pressable
        style={[styles.card, { backgroundColor: theme.backgroundElement }]}
        onPress={() => (flipped ? speak(current.reading || current.term) : reveal())}>
        <View style={styles.deckTag}>
          <ThemedText type="small" style={{ color: BRAND }}>
            {current.deck}
          </ThemedText>
        </View>

        <ThemedText style={styles.term}>{current.term}</ThemedText>

        {flipped ? (
          <View style={styles.back}>
            <View style={styles.readingRow}>
              <ThemedText type="subtitle" style={styles.reading}>
                {current.reading}
              </ThemedText>
              <Pressable onPress={() => speak(current.reading || current.term)} hitSlop={8} style={styles.speakBtn}>
                <Ionicons name="volume-high" size={20} color={BRAND} />
              </Pressable>
            </View>
            <ThemedText type="subtitle" style={styles.meaning}>
              {current.meaning}
            </ThemedText>
            <View style={[styles.exBox, { backgroundColor: theme.background }]}>
              <ThemedText type="small">{current.example}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {current.exampleKo}
              </ThemedText>
            </View>
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary" style={styles.tapHint}>
            탭하면 뜻이 보여요
          </ThemedText>
        )}
      </Pressable>

      {/* 평가 버튼 */}
      {flipped ? (
        <View style={styles.rateRow}>
          <RateBtn label="모름" color="#e35d5d" onPress={() => rate('again')} />
          <RateBtn label="애매" color="#e0a73c" onPress={() => rate('hard')} />
          <RateBtn label="알아" color="#3cb37a" onPress={() => rate('easy')} />
        </View>
      ) : (
        <Pressable style={styles.revealBtn} onPress={reveal}>
          <ThemedText type="smallBold" style={{ color: '#fff' }}>
            뜻 보기
          </ThemedText>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

function RateBtn({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <Pressable style={[styles.rateBtn, { backgroundColor: color }]} onPress={onPress}>
      <ThemedText type="smallBold" style={{ color: '#fff' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: Spacing.four, gap: Spacing.three },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.two, padding: Spacing.five },
  centerText: { textAlign: 'center' },
  bigEmoji: { fontSize: 64 },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  progressTrack: { flex: 1, height: 8, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 999, backgroundColor: BRAND },
  card: {
    flex: 1,
    borderRadius: Spacing.four,
    padding: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  deckTag: {
    position: 'absolute',
    top: Spacing.three,
    left: Spacing.three,
    backgroundColor: 'rgba(227,71,122,0.12)',
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: 999,
  },
  term: { fontSize: 48, fontWeight: '700', lineHeight: 56, textAlign: 'center' },
  tapHint: { marginTop: Spacing.two },
  back: { alignItems: 'center', gap: Spacing.two, alignSelf: 'stretch' },
  readingRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  reading: { fontSize: 22, lineHeight: 28 },
  meaning: { fontSize: 24, lineHeight: 30, color: BRAND, textAlign: 'center' },
  speakBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(227,71,122,0.12)',
  },
  exBox: { alignSelf: 'stretch', padding: Spacing.three, borderRadius: Spacing.three, gap: 2, marginTop: Spacing.two },
  rateRow: { flexDirection: 'row', gap: Spacing.two },
  rateBtn: { flex: 1, alignItems: 'center', paddingVertical: Spacing.three, borderRadius: 999 },
  revealBtn: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: 999,
    backgroundColor: BRAND,
  },
  primaryBtn: {
    marginTop: Spacing.three,
    backgroundColor: BRAND,
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
});
