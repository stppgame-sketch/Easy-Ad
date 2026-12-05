import { useEffect } from 'react';
import {
  googleMapUrl,
  googleSearchUrl,
  kakaoMapUrl,
  kakaoSearchUrl,
  openNaverMap,
  openNaverSearch,
} from './mapLinks';
import styles from './MapChooser.module.css';

interface MapChooserProps {
  open: boolean;
  onClose: () => void;
  point: { lat: number; lng: number } | null; // 장소 글자가 없는 옛 광고일 때만 쓰는 좌표
  searchText: string; // 이 주소·이름으로 각 지도에서 검색해서 엽니다.
  name: string; // 좌표로 열 때 지도에 표시할 이름
}

// "위치"를 눌렀을 때 뜨는 지도 선택 창: 네이버지도 / 카카오맵 / 구글지도
export default function MapChooser({ open, onClose, point, searchText, name }: MapChooserProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  // 적어 둔 주소·이름이 있으면 그 글자로 검색해서 열고, 글자가 없을 때만 좌표를 씁니다.
  const byText = searchText.trim() !== '';
  const coords = !byText && point ? point : null;
  const kakao = coords ? kakaoMapUrl(coords.lat, coords.lng, name) : kakaoSearchUrl(searchText);
  const google = coords ? googleMapUrl(coords.lat, coords.lng) : googleSearchUrl(searchText);

  function handleNaver() {
    if (coords) openNaverMap(coords.lat, coords.lng, name);
    else openNaverSearch(searchText);
    onClose();
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label="지도 앱 선택"
        onClick={(event) => event.stopPropagation()}
      >
        <p className={styles.title}>어느 지도로 볼까요?</p>
        <p className={styles.place}>📍 {searchText || name}</p>
        <div className={styles.buttons}>
          <button type="button" className={`${styles.button} ${styles.naver}`} onClick={handleNaver}>
            네이버지도
          </button>
          <a
            className={`${styles.button} ${styles.kakao}`}
            href={kakao}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
          >
            카카오맵
          </a>
          <a
            className={`${styles.button} ${styles.google}`}
            href={google}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
          >
            구글지도
          </a>
        </div>
        <button type="button" className={styles.cancel} onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  );
}
