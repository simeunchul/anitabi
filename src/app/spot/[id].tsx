import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { PilgrimageMap } from '@/components/pilgrimage-map';
import { SpotImage } from '@/components/spot-image';
import { ThemedText } from '@/components/themed-text';
import { getSpotById, SPOT_TYPE_EMOJI } from '@/data/spots';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';

export default function SpotDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const spot = getSpotById(id);

  if (!spot) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: '성지 상세' }} />
        <ThemedText type="subtitle">성지를 찾을 수 없어요</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          id: {id}
        </ThemedText>
      </View>
    );
  }

  function openInMaps() {
    if (!spot) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`;
    Linking.openURL(url);
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: spot.title }} />

      {/* 실제 장소 사진 (위키피디아) */}
      <SpotImage spot={spot} height={220} rounded={Spacing.four} />

      {/* 헤더 */}
      <View style={styles.hero}>
        <ThemedText style={styles.heroEmojiBadge}>{spot.emoji}</ThemedText>
        <ThemedText type="small" style={{ color: BRAND }}>
          {spot.anime} · {spot.animeJa}
        </ThemedText>
        <ThemedText type="title" style={styles.title}>
          {spot.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {spot.titleJa}
        </ThemedText>
      </View>

      {/* 위치·유형 배지 */}
      <View style={styles.metaRow}>
        <View style={[styles.metaBadge, { backgroundColor: 'rgba(227,71,122,0.12)' }]}>
          <ThemedText type="small" style={{ color: BRAND }}>
            {SPOT_TYPE_EMOJI[spot.spotType]} {spot.spotType}
          </ThemedText>
        </View>
        <View style={[styles.metaBadge, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="location" size={14} color={BRAND} />
          <ThemedText type="small">{spot.region}</ThemedText>
        </View>
        <View style={[styles.metaBadge, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name="business" size={14} color={BRAND} />
          <ThemedText type="small">{spot.prefecture}</ThemedText>
        </View>
      </View>

      {/* 미니 지도 */}
      <View style={styles.mapBox}>
        <PilgrimageMap spots={[spot]} />
      </View>

      {/* 설명 */}
      <Section title="어떤 장면?" icon="film">
        {spot.description}
      </Section>
      <Section title="가는 법" icon="navigate">
        {spot.accessTip}
      </Section>

      {/* 구글맵 열기 */}
      <Pressable style={styles.mapBtn} onPress={openInMaps}>
        <Ionicons name="map" size={18} color="#fff" />
        <ThemedText type="smallBold" style={{ color: '#fff' }}>
          구글 지도에서 길찾기
        </ThemedText>
      </Pressable>
    </ScrollView>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  children: string;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.sectionHead}>
        <Ionicons name={icon} size={16} color={BRAND} />
        <ThemedText type="smallBold">{title}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={styles.sectionText}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  hero: {
    alignItems: 'center',
    gap: 2,
    marginTop: -Spacing.two,
  },
  heroEmojiBadge: {
    fontSize: 30,
    lineHeight: 36,
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
    textAlign: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two - 2,
    borderRadius: 999,
  },
  mapBox: {
    height: 220,
    borderRadius: Spacing.four,
    overflow: 'hidden',
  },
  section: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  sectionText: {
    lineHeight: 22,
  },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    backgroundColor: BRAND,
    paddingVertical: Spacing.three,
    borderRadius: 999,
    marginTop: Spacing.two,
  },
});
