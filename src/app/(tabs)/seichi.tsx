import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { PilgrimageMap } from '@/components/pilgrimage-map';
import { ThemedText } from '@/components/themed-text';
import { ANIME_GROUPS, getSpotById, SPOTS } from '@/data/spots';
import { ANIME_ROUTES, getRouteSpots, THEME_ROUTES, type Route } from '@/data/routes';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatKm, totalRouteKm } from '@/utils/geo';

const BRAND = '#e3477a';

type Mode = 'map' | 'route';

export default function SeichiScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('map');
  const [selectedAnime, setSelectedAnime] = useState<string | null>(null);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);

  const filteredSpots = useMemo(
    () => (selectedAnime ? SPOTS.filter((s) => s.anime === selectedAnime) : SPOTS),
    [selectedAnime]
  );

  const selectedSpot = selectedSpotId ? getSpotById(selectedSpotId) : undefined;

  function pickFilter(anime: string | null) {
    setSelectedAnime(anime);
    setSelectedSpotId(null);
  }

  function goRoute(routeId: string) {
    router.push({ pathname: '/route/[id]', params: { id: routeId } });
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* 모드 토글 */}
      <View style={styles.segmentWrap}>
        <View style={[styles.segment, { backgroundColor: theme.backgroundElement }]}>
          <SegBtn label="🗺️ 지도" active={mode === 'map'} onPress={() => setMode('map')} />
          <SegBtn label="🧭 코스" active={mode === 'route'} onPress={() => setMode('route')} />
        </View>
      </View>

      {mode === 'map' ? (
        <>
          {/* 작품 필터 칩 */}
          <View style={styles.filterWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}>
              <Chip
                label={`전체 ${SPOTS.length}`}
                active={selectedAnime === null}
                onPress={() => pickFilter(null)}
              />
              {ANIME_GROUPS.map((g) => (
                <Chip
                  key={g.anime}
                  label={`${g.emoji} ${g.anime}`}
                  active={selectedAnime === g.anime}
                  onPress={() => pickFilter(g.anime)}
                />
              ))}
            </ScrollView>
          </View>

          {/* 지도 */}
          <View style={styles.mapWrap}>
            <PilgrimageMap spots={filteredSpots} onSelect={setSelectedSpotId} />
          </View>

          {/* 선택된 성지 카드 */}
          {selectedSpot && (
            <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
              <Pressable style={styles.cardClose} onPress={() => setSelectedSpotId(null)} hitSlop={8}>
                <Ionicons name="close" size={20} color={theme.textSecondary} />
              </Pressable>
              <ThemedText style={styles.cardEmoji}>{selectedSpot.emoji}</ThemedText>
              <View style={styles.cardBody}>
                <ThemedText type="small" style={{ color: BRAND }}>
                  {selectedSpot.anime} · {selectedSpot.animeJa}
                </ThemedText>
                <ThemedText type="subtitle" style={styles.cardTitle}>
                  {selectedSpot.title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  📍 {selectedSpot.region} · {selectedSpot.prefecture}
                </ThemedText>
                <Pressable
                  style={styles.detailBtn}
                  onPress={() =>
                    router.push({ pathname: '/spot/[id]', params: { id: selectedSpot.id } })
                  }>
                  <ThemedText type="smallBold" style={styles.detailBtnText}>
                    자세히 보기
                  </ThemedText>
                  <Ionicons name="chevron-forward" size={14} color="#fff" />
                </Pressable>
              </View>
            </View>
          )}
        </>
      ) : (
        /* 코스 목록 */
        <ScrollView contentContainerStyle={styles.routeList}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.routeIntro}>
            성지를 잇는 추천 여행 코스예요. 탭하면 동선과 순서를 지도에서 볼 수 있어요.
          </ThemedText>

          <ThemedText type="smallBold" style={styles.routeSection}>
            🎯 테마 코스
          </ThemedText>
          {THEME_ROUTES.map((r) => (
            <RouteCard key={r.id} route={r} onPress={() => goRoute(r.id)} />
          ))}

          <ThemedText type="smallBold" style={styles.routeSection}>
            📺 애니별 코스
          </ThemedText>
          {ANIME_ROUTES.map((r) => (
            <RouteCard key={r.id} route={r} onPress={() => goRoute(r.id)} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function SegBtn({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.segBtn, active && { backgroundColor: theme.background }]}>
      <ThemedText type="smallBold" style={{ color: active ? BRAND : theme.textSecondary }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, { backgroundColor: active ? BRAND : theme.backgroundElement }]}>
      <ThemedText type="smallBold" style={{ color: active ? '#fff' : theme.text }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function RouteCard({ route, onPress }: { route: Route; onPress: () => void }) {
  const theme = useTheme();
  const spots = getRouteSpots(route);
  const total = totalRouteKm(spots);
  return (
    <Pressable
      style={[styles.routeCard, { backgroundColor: theme.backgroundElement }]}
      onPress={onPress}>
      <ThemedText style={styles.routeEmoji}>{route.emoji}</ThemedText>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold" style={styles.routeTitle}>
          {route.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
          {route.summary}
        </ThemedText>
        <View style={styles.routeMeta}>
          <ThemedText type="small" style={{ color: BRAND }}>
            {spots.length}곳 · 약 {formatKm(total)} · {route.region}
          </ThemedText>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  segmentWrap: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  segment: { flexDirection: 'row', borderRadius: 999, padding: 3 },
  segBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two - 1,
    borderRadius: 999,
  },
  filterWrap: { paddingVertical: Spacing.two },
  filterRow: { paddingHorizontal: Spacing.three, gap: Spacing.two },
  chip: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two - 2, borderRadius: 999 },
  mapWrap: { flex: 1, overflow: 'hidden' },
  card: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: Spacing.three,
    flexDirection: 'row',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.four,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  cardClose: { position: 'absolute', top: Spacing.two, right: Spacing.two, zIndex: 2 },
  cardEmoji: { fontSize: 40, lineHeight: 48 },
  cardBody: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 22, lineHeight: 28 },
  detailBtn: {
    marginTop: Spacing.two,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: BRAND,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two - 2,
    borderRadius: 999,
  },
  detailBtnText: { color: '#fff' },
  routeList: { padding: Spacing.three, gap: Spacing.two },
  routeIntro: { marginBottom: Spacing.one },
  routeSection: { marginTop: Spacing.two, marginBottom: 2 },
  routeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  routeEmoji: { fontSize: 34 },
  routeTitle: { fontSize: 16 },
  routeMeta: { marginTop: 2 },
});
