// 장소·주소 검색: OpenStreetMap 의 무료 검색 서버(Nominatim)를 사용합니다.
// 이용 규칙(운영 정책)을 지키기 위해
//  - 사용자가 "검색" 버튼/Enter 를 눌렀을 때만 요청하고 (자동완성 없음)
//  - 앱 전체 기준 초당 1회를 넘기지 않도록 간격을 두며
//  - 같은 검색어는 다시 요청하지 않고 저장해 둔 결과를 씁니다.
// 검색 화면에는 "© OpenStreetMap contributors" 출처를 표시합니다.
export interface PlaceResult {
  name: string;
  lat: number;
  lng: number;
}

interface NominatimRow {
  display_name?: string;
  lat?: string;
  lon?: string;
}

const MIN_INTERVAL_MS = 1100;
const cache = new Map<string, PlaceResult[]>();
let lastRequestAt = 0;

// "역삼동, 강남구, 서울특별시, 06232, 대한민국" → 우편번호·나라 이름 제거
function shorten(displayName: string): string {
  return displayName
    .split(', ')
    .filter((part) => part !== '대한민국' && !/^\d{5}$/.test(part))
    .slice(0, 4)
    .join(', ');
}

// 실패하면 null, 결과가 없으면 빈 목록
export async function searchPlaces(query: string): Promise<PlaceResult[] | null> {
  const text = query.trim();
  if (text.length < 2) return [];

  const cached = cache.get(text);
  if (cached) return cached;

  const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait));
  lastRequestAt = Date.now();

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('q', text);
    url.searchParams.set('limit', '6');
    url.searchParams.set('countrycodes', 'kr');
    url.searchParams.set('accept-language', 'ko');

    const response = await fetch(url.toString());
    if (!response.ok) return null;

    const rows = (await response.json()) as NominatimRow[];
    const results: PlaceResult[] = [];
    for (const row of rows) {
      const lat = Number(row.lat);
      const lng = Number(row.lon);
      if (Number.isFinite(lat) && Number.isFinite(lng) && row.display_name) {
        results.push({ name: shorten(row.display_name), lat, lng });
      }
    }
    cache.set(text, results);
    return results;
  } catch {
    return null;
  }
}
