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
  from?: number; // 몇 번째 광고부터 보여줄지 (기본: 처음부터)
  to?: number; // 몇 번째 광고 앞까지 보여줄지 (기본: 끝까지)
  withStatus?: boolean; // 불러오는 중·오류·빈 목록 안내를 이 구간에서 보여줄지
  withLoader?: boolean; // 스크롤 끝에서 다음 광고를 불러오는 장치를 이 구간에 둘지 (목록의 마지막 구간에만)
  wide?: boolean; // 넓은 화면에서 한 줄에 5개씩 (홈 화면용)
}

// 광고 카드를 격자(모바일 1열, PC 3열)로 보여주고, 스크롤을 내리면 다음 광고를 자동으로 불러옵니다.
export default function FeedGrid({
  feed,
  emptyText,
  paused = false,
  from = 0,
  to,
  withStatus = true,
  withLoader = true,
  wide = false,
}: FeedGridProps) {
  const endRef = useRef<HTMLDivElement>(null);
  useOnVisible(
    endRef,
    feed.loadMore,
    withLoader && !paused && feed.status === 'ready' && feed.hasMore && !feed.loadingMore,
  );
  const part = feed.items.slice(from, to);

  return (
    <div>
      {!isSupabaseConfigured && <p className={styles.notice}>서버 연결 정보가 아직 없어요.</p>}
      {withStatus && isSupabaseConfigured && !paused && feed.status === 'loading' && (
        <p className={styles.notice}>불러오는 중…</p>
      )}
      {withStatus && isSupabaseConfigured && !paused && feed.status === 'error' && (
        <div className={styles.empty}>
          <p>광고를 불러오지 못했어요.</p>
          <button type="button" className={styles.btn} onClick={feed.reload}>
            다시 시도
          </button>
        </div>
      )}

      {withStatus && !paused && feed.status === 'ready' && feed.items.length === 0 && (
        <div className={styles.empty}>
          <p>{emptyText}</p>
          <Link to="/write" className={styles.btn}>
            첫 광고 올리기
          </Link>
        </div>
      )}

      {!paused && feed.status === 'ready' && part.length > 0 && (
        <div className={wide ? `${styles.grid} ${styles.wide}` : styles.grid}>
          {part.map((ad) => (
            <FeedCard key={ad.id} ad={ad} />
          ))}
        </div>
      )}

      {withLoader && (
        <div ref={endRef} className={styles.end}>
          {feed.loadingMore && <p className={styles.notice}>불러오는 중…</p>}
          {!paused && feed.status === 'ready' && !feed.hasMore && feed.items.length > 0 && (
            <p className={styles.notice}>모든 광고를 다 봤어요.</p>
          )}
        </div>
      )}
    </div>
  );
}
