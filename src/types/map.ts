export interface LatLng {
  lat: number;
  lng: number;
}

// 광고에 저장하는 위치: 좌표 + 사용자가 적은 주소 설명
export interface LocationValue extends LatLng {
  addressText: string;
}

// 서비스 대상(대한민국) 범위. 이 밖의 좌표는 저장하지 않습니다.
const KOREA = { minLat: 32, maxLat: 39.5, minLng: 123.5, maxLng: 132.5 };

export function isInKorea(point: LatLng): boolean {
  return (
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng) &&
    point.lat >= KOREA.minLat &&
    point.lat <= KOREA.maxLat &&
    point.lng >= KOREA.minLng &&
    point.lng <= KOREA.maxLng
  );
}
