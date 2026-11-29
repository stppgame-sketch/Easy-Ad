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

// 네이버 지도: 휴대폰에서는 앱(nmap://)을 먼저 열고, 앱이 없거나 PC 라면 웹 검색 화면으로 이동합니다.
export function openNaverMap(lat: number, lng: number, name: string, query: string): void {
  const webUrl = `https://map.naver.com/p/search/${encodeURIComponent(query || name)}`;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (!isMobile) {
    window.open(webUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  const appUrl =
    `nmap://place?lat=${lat}&lng=${lng}` +
    `&name=${encodeURIComponent(cleanName(name))}` +
    `&appname=${encodeURIComponent(window.location.origin)}`;

  // 앱이 열리면 이 화면이 가려집니다(hidden). 1.5초 안에 가려지지 않으면 웹으로 이동합니다.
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
