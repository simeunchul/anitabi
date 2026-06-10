import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ANIME_GROUPS, SPOTS } from '@/data/spots';
import { getRouteSpots, THEME_ROUTES } from '@/data/routes';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatKm, totalRouteKm } from '@/utils/geo';

const BRAND = '#e3477a';

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();

  // 날짜에 따라 매일 바뀌는 '오늘의 성지'
  const featured = SPOTS[new Date().getDate() % SPOTS.length];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* 브랜드 헤더 */}
        <View style={styles.header}>
          <ThemedText style={styles.logo}>アニ旅</ThemedText>
          <ThemedText type="subtitle" style={styles.brandKo}>
            아니타비
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.tagline}>
            애니 성지를 찾아 떠나는 일본 여행 · 가는 길에 일본어까지
          </ThemedText>
        </View>

        {/* 통계 */}
        <View style={styles.statRow}>
          <Stat value={SPOTS.length} label="등록된 성지" />
          <Stat value={ANIME_GROUPS.length} label="작품" />
          <Stat
            value={new Set(SPOTS.map((s) => s.prefecture)).size}
            label="현/도"
          />
        </View>

        {/* 오늘의 성지 */}
        <ThemedText type="smallBold" style={styles.sectionLabel}>
          오늘의 성지
        </ThemedText>
        <Pressable
          style={[styles.featured, { backgroundColor: theme.backgroundElement }]}
          onPress={() => router.push({ pathname: '/spot/[id]', params: { id: featured.id } })}>
          <ThemedText style={styles.featuredEmoji}>{featured.emoji}</ThemedText>
          <View style={styles.featuredBody}>
            <ThemedText type="small" style={{ color: BRAND }}>
              {featured.anime}
            </ThemedText>
            <ThemedText type="subtitle" style={styles.featuredTitle}>
              {featured.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              {featured.description}
            </ThemedText>
          </View>
        </Pressable>

        {/* 추천 코스 */}
        <ThemedText type="smallBold" style={styles.sectionLabel}>
          추천 여행 코스
        </ThemedText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.routeRow}>
          {THEME_ROUTES.map((r) => {
            const spots = getRouteSpots(r);
            return (
              <Pressable
                key={r.id}
                style={[styles.routeCardH, { backgroundColor: theme.backgroundElement }]}
                onPress={() => router.push({ pathname: '/route/[id]', params: { id: r.id } })}>
                <ThemedText style={styles.routeEmojiH}>{r.emoji}</ThemedText>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {r.title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                  {r.summary}
                </ThemedText>
                <ThemedText type="small" style={styles.routeMetaH}>
                  {spots.length}곳 · 약 {formatKm(totalRouteKm(spots))}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 바로가기 */}
        <ThemedText type="smallBold" style={styles.sectionLabel}>
          둘러보기
        </ThemedText>
        <View style={styles.quickGrid}>
          <Quick
            icon="map"
            title="성지순례 지도"
            desc="지도에서 성지 찾기"
            onPress={() => router.push('/seichi')}
          />
          <Quick
            icon="book"
            title="일본어"
            desc="단어 플래시카드 · 발음"
            onPress={() => router.push('/nihongo')}
          />
          <Quick
            icon="chatbubbles"
            title="여행 회화"
            desc="곧 추가될 기능"
            onPress={() => router.push('/kaiwa')}
            soon
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={[styles.statValue, { color: BRAND }]}>{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

function Quick({
  icon,
  title,
  desc,
  onPress,
  soon,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc: string;
  onPress: () => void;
  soon?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      style={[styles.quick, { backgroundColor: theme.backgroundElement }]}
      onPress={onPress}>
      <View style={styles.quickIcon}>
        <Ionicons name={icon} size={22} color={BRAND} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.quickTitleRow}>
          <ThemedText type="smallBold">{title}</ThemedText>
          {soon && (
            <View style={styles.soonBadge}>
              <ThemedText style={styles.soonText}>준비중</ThemedText>
            </View>
          )}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {desc}
        </ThemedText>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  header: {
    alignItems: 'center',
    gap: 2,
    marginBottom: Spacing.two,
  },
  logo: {
    fontSize: 44,
    fontWeight: '700',
    color: BRAND,
    lineHeight: 52,
  },
  brandKo: {
    fontSize: 24,
    lineHeight: 30,
  },
  tagline: {
    textAlign: 'center',
    marginTop: Spacing.one,
  },
  statRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    gap: 2,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 32,
  },
  sectionLabel: {
    marginTop: Spacing.two,
    marginBottom: -Spacing.one,
  },
  featured: {
    flexDirection: 'row',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.four,
    alignItems: 'center',
  },
  featuredEmoji: {
    fontSize: 44,
    lineHeight: 52,
  },
  featuredBody: {
    flex: 1,
    gap: 2,
  },
  featuredTitle: {
    fontSize: 22,
    lineHeight: 28,
  },
  routeRow: {
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingRight: Spacing.four,
  },
  routeCardH: {
    width: 210,
    minHeight: 124,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: 3,
  },
  routeEmojiH: {
    fontSize: 28,
    lineHeight: 34,
  },
  routeMetaH: {
    color: BRAND,
    marginTop: 'auto',
  },
  quickGrid: {
    gap: Spacing.two,
  },
  quick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(227,71,122,0.12)',
  },
  quickTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  soonBadge: {
    backgroundColor: 'rgba(227,71,122,0.15)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  soonText: {
    fontSize: 10,
    fontWeight: '700',
    color: BRAND,
  },
});
