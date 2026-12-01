import { useEffect, useMemo, useState } from 'react';
import { fetchPopularAds } from '../ads/adsApi';
import { fetchPopularSearches } from '../ads/socialApi';
import { useAdFeed } from '../ads/useAdFeed';
import { useRegion } from '../region/RegionContext';
import { regionScope } from '../region/regionLabel';
import CategoryRow from './components/CategoryRow';
import FeedGrid from './components/FeedGrid';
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

      <div className={styles.grid}>
        <div className={styles.mainCol}>
          <HotSection ads={popular} />
          <div className={styles.triple}>
            <NearbyCard />
            <PopularSearchCard terms={terms} />
            <TopAdsCard ads={popular} />
          </div>
        </div>
        <aside className={styles.side}>
          <DiscoveryCard ad={discovery} onRefresh={() => setShift((n) => n + 1)} />
          <PromoBanner />
        </aside>
      </div>

      <section className={styles.latest} aria-label="새로 올라온 광고">
        <h2 className={styles.latestTitle}>새로 올라온 광고</h2>
        <FeedGrid feed={feed} emptyText="아직 올라온 광고가 없어요." />
      </section>
    </>
  );
}
