import Icon from '../../../components/ui/Icon';
import type { AdSummary } from '../../../types/ad';
import styles from './AdCounts.module.css';

const compact = (n: number) => (n >= 10000 ? `${(n / 10000).toFixed(1)}만` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

interface AdCountsProps {
  ad: Pick<AdSummary, 'viewCount' | 'likeCount' | 'commentCount'>;
}

// 👁 조회수  ♥ 추천 수  💬 댓글 수
export default function AdCounts({ ad }: AdCountsProps) {
  return (
    <span className={styles.row}>
      <span className={styles.item} aria-label={`조회수 ${ad.viewCount}`}>
        <Icon name="eye" size={15} />
        {compact(ad.viewCount)}
      </span>
      <span className={styles.item} aria-label={`추천 ${ad.likeCount}`}>
        <Icon name="heart" size={15} />
        {compact(ad.likeCount)}
      </span>
      <span className={styles.item} aria-label={`댓글 ${ad.commentCount}`}>
        <Icon name="message" size={15} />
        {compact(ad.commentCount)}
      </span>
    </span>
  );
}
