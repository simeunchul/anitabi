import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import {
  anitabiScenes,
  loadBackendUrl,
  sceneCard,
  type AnitabiScene,
  type BackendToken,
  type SceneCardResult,
} from '@/lib/backend';
import { lookupWord, type JishoEntry } from '@/lib/jisho';
import { addUserCard, buildUserCard } from '@/lib/userCards';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';

type Anime = { name: string; bgmId: number; anilistId: number; emoji: string };
// 검증된 작품부터 (bgmId=Bangumi, anilistId=AniList)
const ANIME: Anime[] = [{ name: '봇치 더 록', bgmId: 328609, anilistId: 130003, emoji: '🎸' }];

function fmtTime(sec?: number | null): string | null {
  if (sec == null) return null;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function SceneCardScreen() {
  const theme = useTheme();
  const [backendUrl, setBackendUrl] = useState('');
  const [anime, setAnime] = useState<Anime>(ANIME[0]);
  const [scenes, setScenes] = useState<AnitabiScene[]>([]);
  const [loadingScenes, setLoadingScenes] = useState(false);
  const [scenesErr, setScenesErr] = useState('');
  const [index, setIndex] = useState(-1);
  const [card, setCard] = useState<SceneCardResult | null>(null);
  const [loadingCard, setLoadingCard] = useState(false);
  const [meanings, setMeanings] = useState<Record<string, JishoEntry>>({});
  const [saved, setSaved] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadBackendUrl().then(setBackendUrl);
    return () => {
      Speech.stop();
    };
  }, []);

  useEffect(() => {
    if (!backendUrl) return;
    let alive = true;
    (async () => {
      setLoadingScenes(true);
      setScenes([]);
      setCard(null);
      setIndex(-1);
      setScenesErr('');
      try {
        const res = await anitabiScenes(backendUrl, anime.bgmId);
        if (!alive) return;
        if (res.scenes?.length) setScenes(res.scenes);
        else setScenesErr(res.message ?? '장면을 불러오지 못했어요.');
      } catch {
        if (alive) setScenesErr('백엔드에 연결하지 못했어요. (서버 실행/주소 확인)');
      }
      if (alive) setLoadingScenes(false);
    })();
    return () => {
      alive = false;
    };
  }, [backendUrl, anime]);

  async function openScene(i: number) {
    setIndex(i);
    setLoadingCard(true);
    setCard(null);
    try {
      const res = await sceneCard(backendUrl, {
        bgmId: anime.bgmId,
        anilistId: anime.anilistId,
        index: i,
        window: 18,
        context: anime.name,
      });
      setCard(res);
      prefetchMeanings(res);
    } catch {
      setCard({ error: 'failed', message: '카드를 불러오지 못했어요.' });
    }
    setLoadingCard(false);
  }

  async function prefetchMeanings(res: SceneCardResult) {
    const bases = [
      ...new Set(
        (res.lines ?? [])
          .flatMap((l) => l.tokens)
          .filter((t) => t.content && !t.meaning)
          .map((t) => t.lemma)
      ),
    ].slice(0, 40);
    if (bases.length === 0) return;
    const entries = await Promise.all(bases.map((b) => lookupWord(b).then((r) => [b, r] as const)));
    const map: Record<string, JishoEntry> = {};
    for (const [b, r] of entries) if (r) map[b] = r;
    setMeanings((prev) => ({ ...prev, ...map }));
  }

  function speak(text: string) {
    Speech.stop();
    Speech.speak(text, { language: 'ja-JP', rate: 0.95 });
  }

  async function saveToken(t: BackendToken) {
    const entry: JishoEntry =
      meanings[t.lemma] ?? { word: t.lemma, reading: t.reading, meanings: [], partsOfSpeech: [] };
    await addUserCard(buildUserCard(entry, t.meaning ?? '', ''));
    setSaved((prev) => new Set(prev).add(t.lemma));
  }

  if (!backendUrl) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
        <Stack.Screen options={{ title: '성지 장면으로 배우기' }} />
        <View style={styles.center}>
          <Ionicons name="server-outline" size={40} color={theme.textSecondary} />
          <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center', paddingHorizontal: Spacing.four }}>
            분석 서버 설정이 필요해요. {'\n'}'원하는 장면으로 배우기' 화면에서 서버 주소를 먼저 설정해 주세요.
          </ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  const scene = card?.scene ?? (index >= 0 ? scenes[index] : undefined);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['bottom']}>
      <Stack.Screen options={{ title: '성지 장면으로 배우기' }} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* 작품 선택 */}
        <View style={styles.animeRow}>
          {ANIME.map((a) => {
            const on = a.bgmId === anime.bgmId;
            return (
              <Pressable
                key={a.bgmId}
                onPress={() => setAnime(a)}
                style={[styles.animeChip, { backgroundColor: on ? BRAND : theme.backgroundElement }]}>
                <ThemedText type="smallBold" style={{ color: on ? '#fff' : theme.text }}>
                  {a.emoji} {a.name}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {/* 장면 썸네일 가로 스크롤 */}
        {loadingScenes ? (
          <View style={styles.center}>
            <ActivityIndicator color={BRAND} />
            <ThemedText type="small" themeColor="textSecondary">
              성지 장면 불러오는 중…
            </ThemedText>
          </View>
        ) : scenesErr ? (
          <ThemedText type="small" themeColor="textSecondary">
            {scenesErr}
          </ThemedText>
        ) : (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              장면을 고르면 그 순간 대사를 상황·화자와 함께 배워요 ({scenes.length}장면)
            </ThemedText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
              {scenes.map((sc, i) => (
                <Pressable key={sc.id ?? i} onPress={() => openScene(i)} style={styles.thumbBox}>
                  <Image
                    source={{ uri: sc.thumb || sc.image }}
                    style={[styles.thumb, index === i && { borderColor: BRAND, borderWidth: 3 }]}
                    contentFit="cover"
                  />
                  <ThemedText type="small" numberOfLines={1} style={styles.thumbCap}>
                    {sc.ep ? `${sc.ep}화 ` : ''}
                    {fmtTime(sc.s) ?? ''}
                  </ThemedText>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}

        {/* 선택한 장면 카드 */}
        {loadingCard && (
          <View style={styles.center}>
            <ActivityIndicator color={BRAND} />
            <ThemedText type="small" themeColor="textSecondary">
              대사 분석 중… (자막 + 상황·번역)
            </ThemedText>
          </View>
        )}

        {scene && !loadingCard && (
          <View style={styles.card}>
            <Image source={{ uri: scene.image }} style={styles.still} contentFit="cover" />
            <View style={styles.sceneMeta}>
              <Ionicons name="location" size={14} color={BRAND} />
              <ThemedText type="smallBold" style={{ flex: 1 }}>
                {scene.name || '장면'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {scene.ep ? `${scene.ep}화 · ` : ''}
                {fmtTime(scene.s) ?? ''}
              </ThemedText>
            </View>

            {card?.error && (
              <ThemedText type="small" themeColor="textSecondary">
                {card.message ?? card.error}
              </ThemedText>
            )}

            {card?.situation ? (
              <View style={[styles.situationBox, { backgroundColor: 'rgba(227,71,122,0.10)' }]}>
                <ThemedText type="small" style={{ color: BRAND }}>
                  📖 {card.situation}
                </ThemedText>
              </View>
            ) : null}

            {card?.dialogueSource == null && !card?.error ? (
              <ThemedText type="small" themeColor="textSecondary">
                이 장면엔 가까운 대사가 없어요 (풍경 컷). 다른 장면을 골라보세요.
              </ThemedText>
            ) : null}

            {(card?.lines ?? []).map((line, li) => (
              <View key={li} style={[styles.lineBox, { backgroundColor: theme.backgroundElement }]}>
                <View style={styles.lineHead}>
                  {line.speaker ? (
                    <View style={styles.speakerChip}>
                      <ThemedText type="small" style={{ color: BRAND }}>
                        {line.speaker}
                        {line.tone ? ` · ${line.tone}` : ''}
                      </ThemedText>
                    </View>
                  ) : (
                    <View />
                  )}
                  {fmtTime(line.start) && (
                    <ThemedText type="small" themeColor="textSecondary">
                      {fmtTime(line.start)}
                    </ThemedText>
                  )}
                </View>

                <View style={styles.jpRow}>
                  <ThemedText style={styles.jp}>{line.text}</ThemedText>
                  <Pressable onPress={() => speak(line.text)} hitSlop={8} style={styles.speakBtn}>
                    <Ionicons name="volume-high" size={18} color={BRAND} />
                  </Pressable>
                </View>

                {line.translation ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {line.translation}
                  </ThemedText>
                ) : null}

                <View style={styles.wordWrap}>
                  {line.tokens
                    .filter((t) => t.content)
                    .map((t, j) => {
                      const mean = t.meaning || meanings[t.lemma]?.meanings.slice(0, 2).join(', ');
                      const isSaved = saved.has(t.lemma);
                      return (
                        <View key={`${t.lemma}-${j}`} style={[styles.wordChip, { backgroundColor: theme.background }]}>
                          <Pressable onPress={() => speak(t.reading || t.surface)} style={{ flex: 1 }}>
                            <ThemedText type="smallBold">
                              {t.surface}
                              <ThemedText type="small" themeColor="textSecondary">
                                {'  '}
                                {t.reading}
                              </ThemedText>
                            </ThemedText>
                            {mean ? (
                              <ThemedText type="small" style={{ color: BRAND }}>
                                {mean}
                              </ThemedText>
                            ) : null}
                          </Pressable>
                          <Pressable onPress={() => saveToken(t)} hitSlop={6}>
                            <Ionicons name={isSaved ? 'bookmark' : 'bookmark-outline'} size={18} color={BRAND} />
                          </Pressable>
                        </View>
                      );
                    })}
                </View>
              </View>
            ))}
          </View>
        )}

        {!scene && !loadingScenes && !scenesErr && (
          <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center', marginTop: Spacing.four }}>
            위에서 장면을 골라주세요 👆
          </ThemedText>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.three },
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  animeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  animeChip: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: 999 },
  thumbRow: { gap: Spacing.two, paddingVertical: Spacing.one },
  thumbBox: { width: 116, gap: 2 },
  thumb: { width: 116, height: 72, borderRadius: Spacing.two, backgroundColor: '#0002' },
  thumbCap: { textAlign: 'center' },
  card: { gap: Spacing.three },
  still: { width: '100%', height: 200, borderRadius: Spacing.three, backgroundColor: '#0002' },
  sceneMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  situationBox: { padding: Spacing.three, borderRadius: Spacing.three },
  lineBox: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  lineHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  speakerChip: { backgroundColor: 'rgba(227,71,122,0.12)', paddingHorizontal: Spacing.two, paddingVertical: 2, borderRadius: 999 },
  jpRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  jp: { flex: 1, fontSize: 20, fontWeight: '700', lineHeight: 28 },
  speakBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(227,71,122,0.12)',
  },
  wordWrap: { gap: Spacing.two, marginTop: 2 },
  wordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
});
