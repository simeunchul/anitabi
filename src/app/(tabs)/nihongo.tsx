import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ALL_CARDS } from '@/data/cards';
import { SCENES } from '@/data/scenes';
import type { Flashcard } from '@/data/vocab';
import { FLAGS } from '@/lib/flags';
import { dueCount, loadStates, studiedCount, type States } from '@/lib/srs';
import { loadUserCards } from '@/lib/userCards';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';

export default function NihongoScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [states, setStates] = useState<States>({});
  const [userCards, setUserCards] = useState<Flashcard[]>([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([loadStates(), loadUserCards()]).then(([s, u]) => {
        if (!alive) return;
        setStates(s);
        setUserCards(u);
      });
      return () => {
        alive = false;
      };
    }, [])
  );

  // 저장 단어 + 기본 단어 풀 (term 중복 제거)
  const pool = (() => {
    const seen = new Set<string>();
    const out: Flashcard[] = [];
    for (const c of [...userCards, ...ALL_CARDS]) {
      if (seen.has(c.term)) continue;
      seen.add(c.term);
      out.push(c);
    }
    return out;
  })();

  const now = Date.now();
  const studied = studiedCount(states);
  const due = dueCount(pool, states, now);
  const featured = pool[new Date().getDate() % pool.length];

  function speak(text: string) {
    Speech.stop();
    Speech.speak(text, { language: 'ja-JP', rate: 0.95 });
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <ThemedText type="subtitle">애니로 배우는 일본어</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            장면을 듣고 → 뜯어보고 → 다시 듣는 회쌤식 학습 🎧
          </ThemedText>
        </View>

        {/* 통계 */}
        <View style={styles.statRow}>
          <Stat value={pool.length} label="전체 단어" />
          <Stat value={studied} label="학습함" />
          <Stat value={due} label="오늘 복습" highlight />
        </View>

        {/* 원하는 장면으로 배우기 (메인) */}
        {FLAGS.watchAndStudy && (
          <Pressable style={styles.watchCta} onPress={() => router.push('/custom-scene')}>
            <View style={styles.watchIcon}>
              <Ionicons name="sparkles" size={24} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText type="smallBold" style={{ color: '#fff' }}>
                원하는 장면으로 배우기
              </ThemedText>
              <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.85)' }}>
                유튜브 링크 + 대사 붙여넣기 → 단어 자동 분해
              </ThemedText>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </Pressable>
        )}

        {/* 성지 장면으로 배우기 (anitabi 스틸 + 실제 대사) */}
        <Pressable
          style={[styles.sceneCardCta, { backgroundColor: theme.backgroundElement }]}
          onPress={() => router.push('/scene-card')}>
          <ThemedText style={styles.sceneEmoji}>📍</ThemedText>
          <View style={{ flex: 1 }}>
            <ThemedText type="smallBold">성지 장면으로 배우기</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              유명 장면 스틸 + 그 순간 실제 대사 (상황·화자까지)
            </ThemedText>
          </View>
          <Ionicons name="chevron-forward" size={20} color={BRAND} />
        </Pressable>

        {/* 장면으로 배우기 */}
        <ThemedText type="smallBold" style={styles.sectionLabel}>
          🎬 장면으로 배우기
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          자막 없이 듣기 → 문장별 분해 → 다시 듣기, 3단계로 익혀요.
        </ThemedText>
        <View style={styles.sceneList}>
          {SCENES.map((sc) => (
            <Pressable
              key={sc.id}
              style={[styles.sceneCard, { backgroundColor: theme.backgroundElement }]}
              onPress={() => router.push({ pathname: '/scene/[id]', params: { id: sc.id } })}>
              <ThemedText style={styles.sceneEmoji}>{sc.emoji}</ThemedText>
              <View style={{ flex: 1, gap: 1 }}>
                <ThemedText type="small" style={{ color: BRAND }}>
                  {sc.anime} · {sc.level}
                </ThemedText>
                <ThemedText type="smallBold">{sc.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  대사 {sc.lines.length}문장
                </ThemedText>
              </View>
              <Ionicons name="play-circle" size={26} color={BRAND} />
            </Pressable>
          ))}
        </View>

        {/* 단어 복습 (SRS) */}
        <ThemedText type="smallBold" style={styles.sectionLabel}>
          🗂️ 단어 복습 (간격 반복)
        </ThemedText>
        <Pressable style={styles.startBtn} onPress={() => router.push('/study')}>
          <Ionicons name="albums" size={20} color="#fff" />
          <ThemedText type="smallBold" style={styles.startText}>
            {due > 0 ? `복습 시작 · ${due}장` : '새 단어 학습하기'}
          </ThemedText>
        </Pressable>

        {/* 오늘의 단어 */}
        <View style={[styles.featured, { backgroundColor: theme.backgroundElement }]}>
          <View style={styles.featuredTop}>
            <View style={{ flex: 1 }}>
              <ThemedText type="small" themeColor="textSecondary">
                오늘의 단어
              </ThemedText>
              <ThemedText style={styles.featuredTerm}>{featured.term}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {featured.reading}
              </ThemedText>
            </View>
            <Pressable
              style={styles.speakBtn}
              onPress={() => speak(featured.reading || featured.term)}
              hitSlop={8}>
              <Ionicons name="volume-high" size={22} color={BRAND} />
            </Pressable>
          </View>
          <ThemedText type="smallBold" style={{ color: BRAND }}>
            {featured.meaning}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.featuredEx}>
            {featured.example} — {featured.exampleKo}
          </ThemedText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label, highlight }: { value: number; label: string; highlight?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={[styles.statValue, { color: highlight ? BRAND : theme.text }]}>
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three },
  header: { gap: 2, marginBottom: Spacing.one },
  statRow: { flexDirection: 'row', gap: Spacing.two },
  stat: { flex: 1, alignItems: 'center', paddingVertical: Spacing.three, borderRadius: Spacing.three, gap: 2 },
  statValue: { fontSize: 26, fontWeight: '700', lineHeight: 30 },
  watchCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    backgroundColor: BRAND,
    padding: Spacing.three,
    borderRadius: Spacing.four,
  },
  watchIcon: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  sceneCardCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.four,
  },
  sectionLabel: { marginTop: Spacing.two, marginBottom: -Spacing.one },
  sceneList: { gap: Spacing.two },
  sceneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  sceneEmoji: { fontSize: 30 },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    backgroundColor: BRAND,
    paddingVertical: Spacing.three,
    borderRadius: 999,
  },
  startText: { color: '#fff', fontSize: 16 },
  featured: { padding: Spacing.three, borderRadius: Spacing.four, gap: Spacing.two - 2 },
  featuredTop: { flexDirection: 'row', alignItems: 'center' },
  featuredTerm: { fontSize: 30, fontWeight: '700', lineHeight: 36 },
  speakBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(227,71,122,0.12)',
  },
  featuredEx: { marginTop: 2, lineHeight: 20 },
});
