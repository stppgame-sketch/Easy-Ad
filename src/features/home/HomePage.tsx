import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import { isSupabaseConfigured } from '../../lib/env';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { useOnVisible } from '../../lib/useOnVisible';
import { useAdFeed } from '../ads/useAdFeed';
import { useRegion } from '../region/RegionContext';
import { regionScope } from '../region/regionLabel';
import AdTypeTabs from './components/AdTypeTabs';
import CategoryChips from './components/CategoryChips';
import FeedCard from './components/FeedCard';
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

  // 목록 맨 아래 표시가 화면 근처에 오면 다음 광고를 자동으로 불러옵니다.
  const endRef = useRef<HTMLDivElement>(null);
  useOnVisible(
    endRef,
    feed.loadMore,
    feed.status === 'ready' && feed.hasMore && !feed.loadingMore,
  );

  const filtered =
    type !== 'all' || category !== null || keyword.length >= 2 || selection !== null;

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
      <CategoryChips value={category} onChange={setCategory} />

      <section className={styles.list} aria-label="광고 목록">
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
              <FeedCard key={ad.id} ad={ad} />
            ))}
          </div>
        )}

        {/* 이 칸이 화면 근처에 오면 다음 광고를 불러옵니다. */}
        <div ref={endRef} className={styles.end}>
          {feed.loadingMore && <p className={styles.notice}>불러오는 중…</p>}
          {feed.status === 'ready' && !feed.hasMore && feed.items.length > 0 && (
            <p className={styles.notice}>모든 광고를 다 봤어요.</p>
          )}
        </div>
      </section>
    </>
  );
}
