import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';

export default function KaiwaScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.iconCircle, { backgroundColor: theme.backgroundElement }]}>
        <Ionicons name="chatbubbles" size={40} color={BRAND} />
      </View>
      <ThemedText type="subtitle">여행 회화집</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
        식당·역·호텔 등 상황별 일본어 표현과 발음(TTS)을{'\n'}바로 듣고 따라 할 수 있는 기능이 Phase 3에서 들어올 예정이에요.
      </ThemedText>
      <View style={[styles.badge, { backgroundColor: 'rgba(227,71,122,0.12)' }]}>
        <ThemedText type="smallBold" style={{ color: BRAND }}>
          Phase 3 · 준비중
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.five,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  badge: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
  },
});
