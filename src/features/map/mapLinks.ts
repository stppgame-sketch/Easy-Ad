// 다른 지도 서비스를 여는 주소를 만듭니다. (모두 서비스 제공 업체가 공개한 링크 방식이며 API 키·비용이 없습니다)

// 이름에 쉼표가 있으면 주소가 깨지므로 제거합니다.
const cleanName = (name: string) => name.replace(/[,]/g, ' ').trim() || '위치';

// 카카오맵: https://map.kakao.com/link/map/이름,위도,경도
export function kakaoMapUrl(lat: number, lng: number, name: string): string {
  return `https://map.kakao.com/link/map/${encodeURIComponent(cleanName(name))},${lat},${lng}`;
}

// 구글지도: 위도·경도로 위치 표시
export function googleMapUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lng}`;
}

// 네이버 지도: 이름·주소를 "검색"하면 엉뚱한 곳으로 가므로, 위도·경도(좌표)로 그 위치를 직접 엽니다.
// - 웹(PC·휴대폰 브라우저): https://map.naver.com/?lng=경도&lat=위도&title=이름
//   (네이버 클라우드 담당자가 안내한 좌표 호출 방식)
// - 휴대폰: 네이버 지도 앱이 있으면 앱(nmap://place?lat=&lng=&name=&appname=, 네이버 공식)으로 열고,
//   앱이 없으면 위의 웹 주소로 이동합니다.
export function naverWebUrl(lat: number, lng: number, name: string): string {
  return `https://map.naver.com/?lng=${lng}&lat=${lat}&title=${encodeURIComponent(cleanName(name))}`;
}

const isMobileBrowser = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// 앱 주소로 먼저 열고, 1.5초 안에 앱이 열리지 않으면 웹 주소로 이동합니다.
// (앱이 열리면 이 화면이 가려집니다 = document.hidden)
function openAppThenWeb(appUrl: string, webUrl: string): void {
  let appOpened = false;
  const onVisibility = () => {
    if (document.hidden) appOpened = true;
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.location.href = appUrl;
  window.setTimeout(() => {
    document.removeEventListener('visibilitychange', onVisibility);
    if (!appOpened && !document.hidden) window.location.assign(webUrl);
  }, 1500);
}

export function openNaverMap(lat: number, lng: number, name: string): void {
  const webUrl = naverWebUrl(lat, lng, name);
  if (!isMobileBrowser()) {
    window.open(webUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  const appUrl =
    `nmap://place?lat=${lat}&lng=${lng}` +
    `&name=${encodeURIComponent(cleanName(name))}` +
    `&appname=${encodeURIComponent(window.location.origin)}`;
  openAppThenWeb(appUrl, webUrl);
}

// ---- 좌표가 없을 때: 적어 둔 주소·이름으로 "검색"해서 엽니다 ----
const cleanQuery = (text: string) => text.replace(/\s+/g, ' ').trim();

// 카카오맵 검색: https://map.kakao.com/link/search/검색어 (카카오 공식 링크 방식)
export function kakaoSearchUrl(query: string): string {
  return `https://map.kakao.com/link/search/${encodeURIComponent(cleanQuery(query))}`;
}

// 구글지도 검색: https://www.google.com/maps/search/?api=1&query=검색어 (구글 공식 링크 방식)
export function googleSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanQuery(query))}`;
}

// 네이버 지도 검색: 웹 https://map.naver.com/p/search/검색어, 앱 nmap://search?query=&appname= (네이버 공식)
export function naverSearchUrl(query: string): string {
  return `https://map.naver.com/p/search/${encodeURIComponent(cleanQuery(query))}`;
}

export function openNaverSearch(query: string): void {
  const webUrl = naverSearchUrl(query);
  if (!isMobileBrowser()) {
    window.open(webUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  const appUrl =
    `nmap://search?query=${encodeURIComponent(cleanQuery(query))}` +
    `&appname=${encodeURIComponent(window.location.origin)}`;
  openAppThenWeb(appUrl, webUrl);
}
