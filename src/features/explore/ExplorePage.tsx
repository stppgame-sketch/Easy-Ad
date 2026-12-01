import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CATEGORIES } from '../home/data/categories';
import AdTypeTabs from '../home/components/AdTypeTabs';
import CategoryChips from '../home/components/CategoryChips';
import FeedGrid from '../home/components/FeedGrid';
import { useAdFeed } from '../ads/useAdFeed';
import { logSearch } from '../ads/socialApi';
import { useRegion } from '../region/RegionContext';
import { regionScope } from '../region/regionLabel';
import type { AdSort, Bounds } from '../ads/adsApi';
import type { AdType, AdTypeFilter, CategoryId } from '../../types/ad';
import styles from './ExplorePage.module.css';

const TYPES: AdType[] = ['personal', 'business', 'company'];
const NEAR_RADIUS_DEG = 0.03; // 위도·경도 약 3km 범위

type NearState = 'off' | 'asking' | 'ready' | 'denied';

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const { selection } = useRegion();

  // 조건은 주소(?q=&category=&type=&sort=&near=)에 담아서, 새로고침·뒤로 가기에도 유지됩니다.
  const q = (params.get('q') ?? '').trim();
  const categoryParam = params.get('category');
  const category = CATEGORIES.some((c) => c.id === categoryParam) ? (categoryParam as CategoryId) : null;
  const typeParam = params.get('type');
  const type: AdTypeFilter = TYPES.includes(typeParam as AdType) ? (typeParam as AdType) : 'all';
  const sort: AdSort = params.get('sort') === 'popular' ? 'popular' : 'latest';
  const near = params.get('near') === '1';

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  // 검색어는 로그인한 사람의 검색일 때만 인기 검색어 집계에 기록합니다. (서버 함수가 확인)
  useEffect(() => {
    if (q.length >= 2) void logSearch(q);
  }, [q]);

  // 내 주변: 브라우저에게 현재 위치를 물어보고, 주변 좌표 범위를 만듭니다.
  const [nearState, setNearState] = useState<NearState>('off');
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    if (!near) {
      setNearState('off');
      return;
    }
    if (!navigator.geolocation) {
      setNearState('denied');
      return;
    }
    setNearState('asking');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCenter({ lat: position.coords.latitude, lng: position.coords.longitude });
        setNearState('ready');
      },
      () => setNearState('denied'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }, [near]);

  const bounds: Bounds | null = useMemo(
    () =>
      near && center
        ? {
            minLat: center.lat - NEAR_RADIUS_DEG,
            maxLat: center.lat + NEAR_RADIUS_DEG,
            minLng: center.lng - NEAR_RADIUS_DEG,
            maxLng: center.lng + NEAR_RADIUS_DEG,
          }
        : null,
    [near, center],
  );

  const waitingForLocation = near && nearState !== 'ready';

  const feed = useAdFeed({
    scope: near ? null : regionScope(selection),
    type,
    category,
    keyword: q,
    sort,
    bounds,
    enabled: !waitingForLocation,
  });

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>
        {near ? '내 주변 광고' : q ? `"${q}" 검색 결과` : sort === 'popular' ? '인기 광고' : '탐색'}
      </h1>

      {near && nearState === 'asking' && (
        <p className={styles.note}>내 위치를 확인하는 중이에요… (위치 권한을 허용해 주세요)</p>
      )}
      {near && nearState === 'denied' && (
        <p className={styles.noteError}>
          위치를 확인하지 못했어요. 브라우저의 위치 권한을 허용하거나, 위치 정보가 있는 광고만 주변에 나온다는 점을 참고해 주세요.
        </p>
      )}
      {near && nearState === 'ready' && (
        <p className={styles.note}>내 위치 기준 약 3km 안에서, 지도에 위치를 표시한 광고만 보여요.</p>
      )}

      <div className={styles.sortRow} role="group" aria-label="정렬">
        <button type="button" aria-pressed={sort === 'latest'} onClick={() => setParam('sort', null)}>
          최신순
        </button>
        <button type="button" aria-pressed={sort === 'popular'} onClick={() => setParam('sort', 'popular')}>
          인기순
        </button>
        {near ? (
          <button type="button" aria-pressed onClick={() => setParam('near', null)}>
            내 주변 끄기
          </button>
        ) : (
          <button type="button" aria-pressed={false} onClick={() => setParam('near', '1')}>
            내 주변
          </button>
        )}
      </div>

      <AdTypeTabs value={type} onChange={(value) => setParam('type', value === 'all' ? null : value)} />
      <CategoryChips value={category} onChange={(value) => setParam('category', value)} />

      <FeedGrid
        feed={feed}
        paused={waitingForLocation}
        emptyText={near ? '내 주변에 위치가 표시된 광고가 아직 없어요.' : '이 조건에 맞는 광고가 아직 없어요.'}
      />
    </section>
  );
}
