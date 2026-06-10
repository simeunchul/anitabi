import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { PilgrimageMap } from '@/components/pilgrimage-map';
import { ThemedText } from '@/components/themed-text';
import { getRouteById, getRouteSpots } from '@/data/routes';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatKm, haversineKm, totalRouteKm } from '@/utils/geo';

const BRAND = '#e3477a';

export default function RouteDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const route = id ? getRouteById(id) : undefined;

  if (!route) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: '코스' }} />
        <ThemedText type="subtitle">코스를 찾을 수 없어요</ThemedText>
      </View>
    );
  }

  const spots = getRouteSpots(route);
  const total = totalRouteKm(spots);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: route.title }} />

      {/* 동선 지도 */}
      <View style={styles.mapBox}>
        <PilgrimageMap
          spots={spots}
          routeMode
          onSelect={(sid) => router.push({ pathname: '/spot/[id]', params: { id: sid } })}
        />
      </View>

      {/* 헤더 */}
      <View style={styles.head}>
        <ThemedText style={styles.emoji}>{route.emoji}</ThemedText>
        <ThemedText type="subtitle" style={styles.title}>
          {route.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {route.summary}
        </ThemedText>
      </View>

      {/* 요약 배지 */}
      <View style={styles.badgeRow}>
        <Badge icon="location" text={`${spots.length}곳`} />
        <Badge icon="walk" text={`약 ${formatKm(total)}`} />
        <Badge icon="train" text={route.region} />
      </View>

      {(route.season || route.transport) && (
        <View style={[styles.infoCard, { backgroundColor: theme.backgroundElement }]}>
          {route.season && <InfoRow icon="sunny" label="추천 시즌" value={route.season} />}
          {route.transport && <InfoRow icon="bus" label="이동 수단" value={route.transport} />}
        </View>
      )}

      {/* 순서별 정류장 */}
      <ThemedText type="smallBold" style={styles.sectionLabel}>
        코스 순서
      </ThemedText>
      <View>
        {spots.map((s, i) => {
          const legKm = i > 0 ? haversineKm(spots[i - 1], s) : null;
          return (
            <View key={s.id}>
              {legKm !== null && (
                <View style={styles.legRow}>
                  <View style={[styles.legLine, { backgroundColor: theme.backgroundSelected }]} />
                  <ThemedText type="small" themeColor="textSecondary">
                    ↓ 약 {formatKm(legKm)}
                  </ThemedText>
                </View>
              )}
              <Pressable
                style={[styles.stop, { backgroundColor: theme.backgroundElement }]}
                onPress={() => router.push({ pathname: '/spot/[id]', params: { id: s.id } })}>
                <View style={styles.stopNum}>
                  <ThemedText style={styles.stopNumText}>{i + 1}</ThemedText>
                </View>
                <ThemedText style={styles.stopEmoji}>{s.emoji}</ThemedText>
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold">{s.title}</ThemedText>
                  <ThemedText type="small" style={{ color: BRAND }}>
                    {s.anime}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    📍 {s.region}
                  </ThemedText>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
          );
        })}
      </View>

      <ThemedText type="small" themeColor="textSecondary" style={styles.note}>
        * 거리는 지점 간 직선거리 기준이에요. 실제 이동 시간은 교통편에 따라 달라집니다.
      </ThemedText>
    </ScrollView>
  );
}

function Badge({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: theme.backgroundElement }]}>
      <Ionicons name={icon} size={14} color={BRAND} />
      <ThemedText type="small">{text}</ThemedText>
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={16} color={BRAND} />
      <ThemedText type="small" themeColor="textSecondary" style={styles.infoLabel}>
        {label}
      </ThemedText>
      <ThemedText type="small" style={styles.infoValue}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.four, gap: Spacing.three },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mapBox: { height: 260, borderRadius: Spacing.four, overflow: 'hidden' },
  head: { alignItems: 'center', gap: 2 },
  emoji: { fontSize: 44, lineHeight: 52 },
  title: { textAlign: 'center' },
  center: { textAlign: 'center' },
  badgeRow: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two - 2,
    borderRadius: 999,
  },
  infoCard: { padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  infoLabel: { width: 72 },
  infoValue: { flex: 1 },
  sectionLabel: { marginTop: Spacing.two },
  legRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingLeft: 18, paddingVertical: 4 },
  legLine: { width: 2, height: 20 },
  stop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  stopNum: {
    width: 26,
    height: 26,
    borderRadius: 999,
    backgroundColor: BRAND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopNumText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  stopEmoji: { fontSize: 28 },
  note: { marginTop: Spacing.one },
});
