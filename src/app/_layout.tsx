import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="spot/[id]" options={{ title: '성지 상세' }} />
        <Stack.Screen name="route/[id]" options={{ title: '코스' }} />
        <Stack.Screen name="study" options={{ title: '학습' }} />
        <Stack.Screen name="scene/[id]" options={{ title: '장면 학습' }} />
        <Stack.Screen name="custom-scene" options={{ title: '원하는 장면으로 배우기' }} />
        <Stack.Screen name="watch" options={{ title: '보며 공부' }} />
      </Stack>
    </ThemeProvider>
  );
}
