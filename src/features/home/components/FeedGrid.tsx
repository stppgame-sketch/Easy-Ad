import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { isSupabaseConfigured } from '../../../lib/env';
import { useOnVisible } from '../../../lib/useOnVisible';
import type { useAdFeed } from '../../ads/useAdFeed';
import FeedCard from './FeedCard';
import styles from './FeedGrid.module.css';

type Feed = ReturnType<typeof useAdFeed>;

interface FeedGridProps {
  feed: Feed;
  emptyText: string;
  paused?: boolean; // 조건이 준비되지 않았을 때(예: 위치 확인 중)
}

// 광고 카드를 격자(모바일 1열, PC 3열)로 보여주고, 스크롤을 내리면 다음 광고를 자동으로 불러옵니다.
export default function FeedGrid({ feed, emptyText, paused = false }: FeedGridProps) {
  const endRef = useRef<HTMLDivElement>(null);
  useOnVisible(
    endRef,
    feed.loadMore,
    !paused && feed.status === 'ready' && feed.hasMore && !feed.loadingMore,
  );

  return (
    <div>
      {!isSupabaseConfigured && <p className={styles.notice}>서버 연결 정보가 아직 없어요.</p>}
      {isSupabaseConfigured && !paused && feed.status === 'loading' && (
        <p className={styles.notice}>불러오는 중…</p>
      )}
      {isSupabaseConfigured && !paused && feed.status === 'error' && (
        <div className={styles.empty}>
          <p>광고를 불러오지 못했어요.</p>
          <button type="button" className={styles.btn} onClick={feed.reload}>
            다시 시도
          </button>
        </div>
      )}

      {!paused && feed.status === 'ready' && feed.items.length === 0 && (
        <div className={styles.empty}>
          <p>{emptyText}</p>
          <Link to="/write" className={styles.btn}>
            첫 광고 올리기
          </Link>
        </div>
      )}

      {!paused && feed.status === 'ready' && feed.items.length > 0 && (
        <div className={styles.grid}>
          {feed.items.map((ad) => (
            <FeedCard key={ad.id} ad={ad} />
          ))}
        </div>
      )}

      <div ref={endRef} className={styles.end}>
        {feed.loadingMore && <p className={styles.notice}>불러오는 중…</p>}
        {!paused && feed.status === 'ready' && !feed.hasMore && feed.items.length > 0 && (
          <p className={styles.notice}>모든 광고를 다 봤어요.</p>
        )}
      </div>
    </div>
  );
}
