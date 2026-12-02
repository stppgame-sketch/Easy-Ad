import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { isInKorea } from '../../types/map';
import type { LatLng, LocationValue } from '../../types/map';
import { searchPlaces } from './geocode';
import type { PlaceResult } from './geocode';
import MapLinks from './MapLinks';
import MapView from './MapView';
import styles from './LocationPicker.module.css';

interface LocationPickerProps {
  value: LocationValue | null;
  onChange: (next: LocationValue | null) => void;
  title: string; // 다른 지도에서 열 때 표시할 이름
  hideDescription?: boolean; // true 이면 "위치 설명" 입력칸을 숨깁니다. (광고 등록에서는 장소 칸을 따로 씁니다)
}

const round = (n: number) => Math.round(n * 1e6) / 1e6;

export default function LocationPicker({
  value,
  onChange,
  title,
  hideDescription = false,
}: LocationPickerProps) {
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);

  // 위치를 정합니다. 대한민국 밖의 좌표는 받지 않습니다.
  function setPoint(point: LatLng, addressText?: string) {
    if (!isInKorea(point)) {
      setMessage('대한민국 안의 위치만 지정할 수 있어요.');
      return;
    }
    setMessage(null);
    onChange({
      lat: round(point.lat),
      lng: round(point.lng),
      addressText: addressText ?? value?.addressText ?? '',
    });
  }

  async function handleSearch() {
    if (searching) return;
    const text = query.trim();
    if (text.length < 2) {
      setMessage('검색어를 2글자 이상 입력해 주세요.');
      return;
    }
    setSearching(true);
    setMessage(null);
    const list = await searchPlaces(text);
    setSearching(false);

    if (!list) {
      setMessage('검색하지 못했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }
    setResults(list);
    if (list.length === 0) {
      setMessage(
        '검색 결과가 없어요. 도로명 주소나 동 이름으로 다시 검색하거나, 지도를 직접 눌러 위치를 정해 주세요.',
      );
    }
  }

  function handleSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    // 글쓰기 화면 전체가 하나의 입력 양식이라, Enter 가 "등록"으로 이어지지 않게 막고 검색만 합니다.
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleSearch();
    }
  }

  function handleLocate() {
    if (!navigator.geolocation) {
      setMessage('이 기기에서는 현재 위치를 쓸 수 없어요.');
      return;
    }
    setLocating(true);
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        setLocating(false);
        setMyLocation(point);
        setPoint(point);
      },
      (error) => {
        setLocating(false);
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? '위치 권한을 허용해 주세요. (주소창 옆 자물쇠 버튼에서 바꿀 수 있어요)'
            : '현재 위치를 찾지 못했어요.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  function handlePick(place: PlaceResult) {
    setPoint({ lat: place.lat, lng: place.lng }, place.name);
    setResults(null);
  }

  if (!open) {
    return (
      <div className={styles.box}>
        {value ? (
          <p className={styles.summary}>
            📍 {value.addressText || '지도에서 지정한 위치'}
          </p>
        ) : null}
        <div className={styles.row}>
          <button type="button" className={styles.openButton} onClick={() => setOpen(true)}>
            {value ? '지도 열어서 위치 바꾸기' : '지도에서 위치 지정하기'}
          </button>
          {value && (
            <button type="button" className={styles.clear} onClick={() => onChange(null)}>
              위치 지우기
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.box}>
      <div className={styles.searchRow}>
        <input
          className={styles.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleSearchKey}
          placeholder="주소나 동네, 건물 이름으로 검색"
          aria-label="장소 검색"
          autoComplete="off"
        />
        <button
          type="button"
          className={styles.searchButton}
          onClick={() => void handleSearch()}
          disabled={searching}
        >
          {searching ? '검색 중…' : '검색'}
        </button>
      </div>

      {results && results.length > 0 && (
        <ul className={styles.results}>
          {results.map((place) => (
            <li key={`${place.lat},${place.lng},${place.name}`}>
              <button type="button" className={styles.result} onClick={() => handlePick(place)}>
                {place.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {results && results.length > 0 && (
        <p className={styles.credit}>검색: OpenStreetMap Nominatim © OpenStreetMap contributors</p>
      )}

      <MapView
        mode="pick"
        value={value ? { lat: value.lat, lng: value.lng } : null}
        myLocation={myLocation}
        onChange={(point) => setPoint(point)}
      />
      <p className={styles.hint}>
        지도를 누르거나 파란 핀을 끌어서 위치를 정해요. 마우스 휠로 확대·축소할 수 있어요.
      </p>

      <div className={styles.row}>
        <button
          type="button"
          className={styles.locate}
          onClick={handleLocate}
          disabled={locating}
        >
          {locating ? '찾는 중…' : '📍 내 현재 위치'}
        </button>
        {value && (
          <button type="button" className={styles.clear} onClick={() => onChange(null)}>
            위치 지우기
          </button>
        )}
        <button type="button" className={styles.clear} onClick={() => setOpen(false)}>
          접기
        </button>
      </div>

      {message && (
        <p className={styles.message} role="status">
          {message}
        </p>
      )}

      {value && (
        <>
          {!hideDescription && (
            <label className={styles.field}>
              <span className={styles.label}>위치 설명 (선택)</span>
              <input
                className={styles.input}
                value={value.addressText}
                onChange={(e) => onChange({ ...value, addressText: e.target.value })}
                maxLength={200}
                placeholder="예: 역삼역 3번 출구 앞 1층"
                autoComplete="off"
              />
            </label>
          )}
          <MapLinks
            lat={value.lat}
            lng={value.lng}
            name={title || '광고 위치'}
          />
        </>
      )}
    </div>
  );
}
