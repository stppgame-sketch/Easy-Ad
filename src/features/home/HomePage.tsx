import { useEffect, useMemo, useState } from 'react';
import { fetchPopularAds } from '../ads/adsApi';
import { fetchPopularSearches } from '../ads/socialApi';
import { useAdFeed } from '../ads/useAdFeed';
import { useRegion } from '../region/RegionContext';
import { regionScope } from '../region/regionLabel';
import QuickMenu from '../../components/layout/QuickMenu';
import CategoryRow from './components/CategoryRow';
import FeedGrid from './components/FeedGrid';
import AttendanceCard from '../points/AttendanceCard';
import HeroSection from './components/HeroSection';
import {
  DiscoveryCard,
  HotSection,
  NearbyCard,
  PopularSearchCard,
  PromoBanner,
  TopAdsCard,
} from './components/HomeSections';
import type { AdSummary } from '../../types/ad';
import styles from './HomePage.module.css';

const dayOfYear = () => {
  const now = new Date();
  return Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
};

export default function HomePage() {
  const { selection } = useRegion();
  const scope = regionScope(selection);
  const level = scope?.level;
  const code = scope?.code;

  const [popular, setPopular] = useState<AdSummary[] | null>(null);
  const [terms, setTerms] = useState<string[]>([]);
  const [shift, setShift] = useState(0);

  // 인기 광고(핫한 광고·TOP5 공용)는 한 번만 요청합니다.
  useEffect(() => {
    let active = true;
    setPopular(null);
    fetchPopularAds(level && code ? { level, code } : null, 8).then((list) => {
      if (active) setPopular(list ?? []);
    });
    return () => {
      active = false;
    };
  }, [level, code]);

  useEffect(() => {
    let active = true;
    fetchPopularSearches(10).then((list) => {
      if (active) setTerms(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const feed = useAdFeed({ scope, type: 'all', category: null, keyword: '', sort: 'latest' });

  // 오늘의 발견: 새로 올라온 광고 중 사진이 있는 것 하나를 날짜 기준으로 고릅니다. (추가 요청 없음)
  const discovery = useMemo(() => {
    const withPhoto = feed.items.filter((item) => item.thumbPath);
    if (withPhoto.length === 0) return null;
    return withPhoto[(dayOfYear() + shift) % withPhoto.length];
  }, [feed.items, shift]);

return (
    <>
      <HeroSection />
      <CategoryRow />
      <AttendanceCard />

      {/* 1) 새로 올라온 광고 처음 5개 */}
      <section className={styles.feedSection} aria-label="새로 올라온 광고">
        <h2 className={styles.latestTitle}>새로 올라온 광고</h2>
        <FeedGrid
          feed={feed}
          emptyText="아직 올라온 광고가 없어요."
          to={5}
          withLoader={false}
          wide
        />
      </section>

      {/* 폰: 하단 메뉴 대신 여기(광고 5개 아래)에 탐색·찜 등 바로가기 */}
      <QuickMenu />

      {/* 2) 지금 가장 핫한 광고 */}
      <div className={styles.block}>
        <HotSection ads={popular} />
      </div>

      {/* 3) 새로 올라온 광고 다음 5개 */}
      {feed.items.length > 5 && (
        <section className={styles.feedSection} aria-label="이어서 새로 올라온 광고">
          <FeedGrid
            feed={feed}
            emptyText=""
            from={5}
            to={10}
            withStatus={false}
            withLoader={false}
            wide
          />
        </section>
      )}

      {/* 4) 오늘의 발견 (+ 광고 올리기 안내) */}
      <div className={`${styles.block} ${styles.pair}`}>
        <DiscoveryCard ad={discovery} onRefresh={() => setShift((n) => n + 1)} />
        <PromoBanner />
      </div>

      <div className={`${styles.block} ${styles.triple}`}>
        <NearbyCard />
        <PopularSearchCard terms={terms} />
        <TopAdsCard ads={popular} />
      </div>

      {/* 5) 그 아래로는 새로 올라온 광고가 계속 이어집니다 (스크롤하면 더 불러옴) */}
      <section className={styles.feedSection} aria-label="더 많은 새 광고">
        <FeedGrid feed={feed} emptyText="" from={10} withStatus={false} wide />
      </section>
    </>
  );
}
