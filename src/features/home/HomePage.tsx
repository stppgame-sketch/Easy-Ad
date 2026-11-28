import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { isSupabaseConfigured } from '../../lib/env';
import { useAdFeed } from '../ads/useAdFeed';
import { useRegion } from '../region/RegionContext';
import { regionScope } from '../region/regionLabel';
import AdCard from './components/AdCard';
import AdTypeTabs from './components/AdTypeTabs';
import CategoryGrid from './components/CategoryGrid';
import HeroBanner from './components/HeroBanner';
import HomeHeader from './components/HomeHeader';
import type { AdTypeFilter, CategoryId } from '../../types/ad';
import styles from './HomePage.module.css';

export default function HomePage() {
  const { selection } = useRegion();
  const [type, setType] = useState<AdTypeFilter>('all');
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');

  // 검색어는 입력이 잠깐 멈춘 뒤에만 서버에 요청합니다. (불필요한 요청 방지)
  const keyword = useDebouncedValue(searchOpen ? searchText.trim() : '', 450);

  const feed = useAdFeed({
    scope: regionScope(selection),
    type,
    category,
    keyword,
  });

  const filtered = type !== 'all' || category !== null || keyword.length >= 2 || selection !== null;

  return (
    <>
      <HomeHeader
        searchOpen={searchOpen}
        onToggleSearch={() => setSearchOpen((open) => !open)}
      />

      {searchOpen && (
        <div className={styles.search}>
          <Icon name="search" size={18} />
          <input
            className={styles.searchInput}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="광고 제목을 검색해보세요 (2글자 이상)"
            aria-label="광고 검색"
            autoFocus
          />
        </div>
      )}

      <AdTypeTabs value={type} onChange={setType} />
      <HeroBanner />
      <CategoryGrid value={category} onChange={setCategory} />

      <section className={styles.list} aria-label="광고 목록">
        <div className={styles.listHead}>
          <h2 className={styles.listTitle}>우리 동네 광고</h2>
        </div>

        {!isSupabaseConfigured && (
          <p className={styles.notice}>서버 연결 정보가 아직 없어요.</p>
        )}
        {isSupabaseConfigured && feed.status === 'loading' && (
          <p className={styles.notice}>불러오는 중…</p>
        )}
        {isSupabaseConfigured && feed.status === 'error' && (
          <div className={styles.empty}>
            <p>광고를 불러오지 못했어요.</p>
            <button type="button" className={styles.retry} onClick={feed.reload}>
              다시 시도
            </button>
          </div>
        )}

        {feed.status === 'ready' && feed.items.length === 0 && (
          <div className={styles.empty}>
            <p>
              {filtered
                ? '이 조건에 맞는 광고가 아직 없어요.'
                : '아직 올라온 광고가 없어요.'}
            </p>
            <Link to="/write" className={styles.emptyCta}>
              첫 광고 올리기
            </Link>
          </div>
        )}

        {feed.status === 'ready' && feed.items.length > 0 && (
          <div className={styles.cards}>
            {feed.items.map((ad) => (
              <AdCard key={ad.id} ad={ad} />
            ))}
            {feed.hasMore && (
              <button
                type="button"
                className={styles.more}
                onClick={feed.loadMore}
                disabled={feed.loadingMore}
              >
                {feed.loadingMore ? '불러오는 중…' : '더 보기'}
              </button>
            )}
          </div>
        )}
      </section>
    </>
  );
}
