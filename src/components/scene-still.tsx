/**
 * 장면 스틸을 천천히 줌/팬(Ken Burns)해서 "정지 이미지지만 보는 느낌"을 준다.
 * anitabi 등 장면 스크린샷 한 장으로 애니를 보는 듯한 학습 분위기를 연출.
 */
import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  uri: string;
  height?: number;
  style?: ViewStyle;
};

export function SceneStill({ uri, height = 200, style }: Props) {
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);

  useEffect(() => {
    const ease = Easing.inOut(Easing.ease);
    scale.value = withRepeat(withTiming(1.12, { duration: 12000, easing: ease }), -1, true);
    tx.value = withRepeat(withTiming(-14, { duration: 12000, easing: ease }), -1, true);
  }, [scale, tx]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateX: tx.value }],
  }));

  return (
    <View style={[styles.wrap, { height }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, anim]}>
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
});
