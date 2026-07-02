import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import {
  checkHealth,
  loadBackendUrl,
  loadGeminiKey,
  saveBackendUrl,
  saveGeminiKey,
} from '@/lib/backend';
import { useTheme } from '@/hooks/use-theme';

const BRAND = '#e3477a';
const AISTUDIO = 'https://aistudio.google.com/app/apikey';

export default function SettingsScreen() {
  const theme = useTheme();
  const [backendUrl, setBackendUrl] = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [health, setHealth] = useState<boolean | null>(null);
  const [saved, setSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    loadBackendUrl().then(setBackendUrl);
    loadGeminiKey().then(setGeminiKey);
  }, []);

  async function save() {
    await saveBackendUrl(backendUrl);
    await saveGeminiKey(geminiKey);
    setSaved(true);
    setHealth(null);
    if (backendUrl.trim()) setHealth(await checkHealth(backendUrl));
    setTimeout(() => setSaved(false), 1800);
  }

  const hasKey = geminiKey.trim().length > 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="title">설정</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ marginBottom: 8 }}>
          내 API 키와 분석 서버를 여기서 관리해요.
        </ThemedText>

        {/* ── 내 Gemini API 키 ── */}
        <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <View style={styles.cardHead}>
            <Ionicons name="key" size={18} color={BRAND} />
            <ThemedText type="smallBold">내 Gemini API 키</ThemedText>
            {hasKey ? (
              <View style={[styles.badge, { backgroundColor: 'rgba(46,160,90,0.15)' }]}>
                <ThemedText type="small" style={{ color: '#2ea05a' }}>
                  등록됨
                </ThemedText>
              </View>
            ) : (
              <View style={[styles.badge, { backgroundColor: 'rgba(227,71,122,0.15)' }]}>
                <ThemedText type="small" style={{ color: BRAND }}>
                  필요
                </ThemedText>
              </View>
            )}
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            영상·링크 분석은 본인 Gemini 키로 동작해요 (무료, 각자 한도 사용). 키가 없으면 링크 분석이 안 돼요.
          </ThemedText>
          <View style={styles.keyRow}>
            <TextInput
              style={[styles.input, { flex: 1, color: theme.text, backgroundColor: theme.background }]}
              placeholder="AIza... 로 시작하는 키"
              placeholderTextColor={theme.textSecondary}
              value={geminiKey}
              onChangeText={setGeminiKey}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={!showKey}
            />
            <Pressable onPress={() => setShowKey((v) => !v)} hitSlop={8} style={styles.eye}>
              <Ionicons name={showKey ? 'eye-off' : 'eye'} size={20} color={theme.textSecondary} />
            </Pressable>
          </View>
          <Pressable style={styles.link} onPress={() => Linking.openURL(AISTUDIO)}>
            <Ionicons name="open-outline" size={14} color={BRAND} />
            <ThemedText type="small" style={{ color: BRAND }}>
              무료 키 발급받기 (aistudio.google.com)
            </ThemedText>
          </Pressable>
          <ThemedText type="small" themeColor="textSecondary">
            발급 방법: 구글 계정 로그인 → &quot;Create API key&quot; → 키 복사해서 위에 붙여넣기.
          </ThemedText>
        </View>

        {/* ── 분석 서버 ── */}
        <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          <View style={styles.cardHead}>
            <Ionicons name="server" size={18} color={BRAND} />
            <ThemedText type="smallBold">분석 서버</ThemedText>
            {health === true && (
              <View style={[styles.badge, { backgroundColor: 'rgba(46,160,90,0.15)' }]}>
                <ThemedText type="small" style={{ color: '#2ea05a' }}>
                  연결됨
                </ThemedText>
              </View>
            )}
            {health === false && (
              <View style={[styles.badge, { backgroundColor: 'rgba(227,71,122,0.15)' }]}>
                <ThemedText type="small" style={{ color: BRAND }}>
                  연결 안 됨
                </ThemedText>
              </View>
            )}
          </View>
          <TextInput
            style={[styles.input, { color: theme.text, backgroundColor: theme.background }]}
            placeholder="http://192.168.0.x:8000"
            placeholderTextColor={theme.textSecondary}
            value={backendUrl}
            onChangeText={setBackendUrl}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <ThemedText type="small" themeColor="textSecondary">
            PC에서 돌리는 분석 서버 주소. 같은 Wi-Fi면 PC의 LAN IP, 외부면 Tailscale 주소.
          </ThemedText>
        </View>

        <Pressable style={styles.saveBtn} onPress={save}>
          <Ionicons name={saved ? 'checkmark' : 'save'} size={18} color="#fff" />
          <ThemedText type="smallBold" style={{ color: '#fff' }}>
            {saved ? '저장됨!' : '저장 & 연결 확인'}
          </ThemedText>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 16, gap: 14 },
  card: { borderRadius: 14, padding: 14, gap: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginLeft: 'auto' },
  input: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  keyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eye: { padding: 6 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: BRAND,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
  },
});
