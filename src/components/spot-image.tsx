import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { fetchWikiImage } from '@/lib/wiki';
import type { AnimeSpot } from '@/data/spots';

type Props = {
  spot: Pick<AnimeSpot, 'emoji' | 'wikiTitle'>;
  height?: number;
  rounded?: number;
};

/** 성지의 실제 장소 사진. 위키피디아에서 불러오며, 없으면 이모지 폴백. */
export function SpotImage({ spot, height = 200, rounded = 0 }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setUrl(null);
    if (!spot.wikiTitle) {
      setLoading(false);
      return;
    }
    fetchWikiImage(spot.wikiTitle)
      .then((u) => {
        if (alive) {
          setUrl(u);
          setLoading(false);
        }
      })
      .catch(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [spot.wikiTitle]);

  return (
    <View style={[styles.container, { height, borderRadius: rounded }]}>
      {url ? (
        <Image
          source={{ uri: url }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={250}
        />
      ) : (
        <View style={styles.placeholder}>
          {loading ? (
            <ActivityIndicator color="#e3477a" />
          ) : (
            <Text style={styles.emoji}>{spot.emoji}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#1a1a1d',
  },
  placeholder: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(227,71,122,0.10)',
  },
  emoji: {
    fontSize: 56,
  },
});
