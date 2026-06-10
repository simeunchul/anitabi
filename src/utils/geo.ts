/** 지리 계산 유틸 (성지 간 거리 / 동선 정렬) */

export type LatLng = { lat: number; lng: number };

/** 두 좌표 사이의 직선 거리(km) — 하버사인 공식 */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371; // 지구 반지름 km
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** 순서대로 이은 동선의 총 직선 거리(km) */
export function totalRouteKm(points: LatLng[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) {
    sum += haversineKm(points[i - 1], points[i]);
  }
  return sum;
}

/**
 * 최근접 이웃(greedy)으로 동선을 정렬한다.
 * 첫 지점에서 시작해 가장 가까운 미방문 지점을 차례로 잇는다.
 * 반환값은 입력 배열의 인덱스 순서.
 */
export function nearestNeighborOrder<T extends LatLng>(points: T[], startIndex = 0): number[] {
  if (points.length <= 2) return points.map((_, i) => i);
  const visited = new Set<number>([startIndex]);
  const order = [startIndex];
  let current = startIndex;
  while (visited.size < points.length) {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      if (visited.has(i)) continue;
      const d = haversineKm(points[current], points[i]);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    visited.add(best);
    order.push(best);
    current = best;
  }
  return order;
}

/** km를 사람이 읽기 좋은 문자열로 */
export function formatKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)}m`;
  if (km < 10) return `${km.toFixed(1)}km`;
  return `${Math.round(km)}km`;
}
