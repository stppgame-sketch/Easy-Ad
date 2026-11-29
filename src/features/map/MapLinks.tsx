import { googleMapUrl, kakaoMapUrl, openNaverMap } from './mapLinks';
import styles from './MapLinks.module.css';

interface MapLinksProps {
  lat: number;
  lng: number;
  name: string; // 지도에 표시할 이름 (광고 제목 등)
  query: string; // 네이버 검색에 쓸 말 (주소 설명 등)
}

// 지도 아래의 "네이버지도 / 카카오맵 / 구글지도" 버튼
export default function MapLinks({ lat, lng, name, query }: MapLinksProps) {
  return (
    <div className={styles.row}>
      <span className={styles.label}>다른 지도에서 보기</span>
      <div className={styles.buttons}>
        <button
          type="button"
          className={`${styles.button} ${styles.naver}`}
          onClick={() => openNaverMap(lat, lng, name, query)}
        >
          네이버지도
        </button>
        <a
          className={`${styles.button} ${styles.kakao}`}
          href={kakaoMapUrl(lat, lng, name)}
          target="_blank"
          rel="noopener noreferrer"
        >
          카카오맵
        </a>
        <a
          className={`${styles.button} ${styles.google}`}
          href={googleMapUrl(lat, lng)}
          target="_blank"
          rel="noopener noreferrer"
        >
          구글지도
        </a>
      </div>
    </div>
  );
}
