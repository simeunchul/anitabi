import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import type { AnimeSpot } from '@/data/spots';

type Props = {
  spots: AnimeSpot[];
  /** 마커를 탭했을 때 해당 성지 id 전달 */
  onSelect?: (id: string) => void;
  /** true면 spots 순서대로 동선(폴리라인)을 그리고 핀에 번호를 매김 */
  routeMode?: boolean;
};

type LiteSpot = Pick<AnimeSpot, 'id' | 'lat' | 'lng' | 'emoji' | 'title' | 'anime'>;

function buildHtml(spots: LiteSpot[], routeMode: boolean): string {
  const data = JSON.stringify(spots);
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; background: #0b0b0c; }
    .pin {
      display: flex; align-items: center; justify-content: center;
      width: 34px; height: 34px; font-size: 20px;
      background: #ffffff; border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg); box-shadow: 0 2px 6px rgba(0,0,0,0.4);
      border: 2px solid #e3477a;
    }
    .pin > span { transform: rotate(45deg); }
    .num {
      display: flex; align-items: center; justify-content: center;
      width: 30px; height: 30px; font-size: 15px; font-weight: 700;
      color: #fff; background: #e3477a; border-radius: 50%;
      box-shadow: 0 2px 6px rgba(0,0,0,0.4); border: 2px solid #fff;
    }
    .leaflet-container { background: #aadaff; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var spots = ${data};
    var routeMode = ${routeMode ? 'true' : 'false'};
    var map = L.map('map', { zoomControl: true, attributionControl: true }).setView([36.2, 138.2], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    function post(msg) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(msg));
      }
    }

    var pts = [];
    spots.forEach(function (s, i) {
      var icon = routeMode
        ? L.divIcon({ html: '<div class="num">' + (i + 1) + '</div>', className: '', iconSize: [30, 30], iconAnchor: [15, 15] })
        : L.divIcon({ html: '<div class="pin"><span>' + s.emoji + '</span></div>', className: '', iconSize: [34, 34], iconAnchor: [17, 34] });
      var m = L.marker([s.lat, s.lng], { icon: icon, title: s.title }).addTo(map);
      m.on('click', function () { post({ type: 'select', id: s.id }); });
      pts.push([s.lat, s.lng]);
    });

    if (routeMode && pts.length > 1) {
      L.polyline(pts, { color: '#e3477a', weight: 4, opacity: 0.85, dashArray: '1,8', lineCap: 'round' }).addTo(map);
    }

    if (pts.length === 1) {
      map.setView(pts[0], 14);
    } else if (pts.length > 1) {
      map.fitBounds(pts, { padding: [50, 50] });
    }
  </script>
</body>
</html>`;
}

export function PilgrimageMap({ spots, onSelect, routeMode = false }: Props) {
  const html = useMemo(
    () =>
      buildHtml(
        spots.map((s) => ({
          id: s.id,
          lat: s.lat,
          lng: s.lng,
          emoji: s.emoji,
          title: s.title,
          anime: s.anime,
        })),
        routeMode
      ),
    [spots, routeMode]
  );

  return (
    <WebView
      key={html}
      style={styles.web}
      originWhitelist={['*']}
      source={{ html }}
      javaScriptEnabled
      domStorageEnabled
      onMessage={(event) => {
        try {
          const msg = JSON.parse(event.nativeEvent.data) as { type: string; id?: string };
          if (msg.type === 'select' && msg.id) {
            onSelect?.(msg.id);
          }
        } catch {
          // ignore malformed messages
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  web: {
    flex: 1,
    backgroundColor: '#aadaff',
  },
});
