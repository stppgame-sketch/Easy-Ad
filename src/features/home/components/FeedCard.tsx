import { Link } from 'react-router-dom';
import Icon from '../../../components/ui/Icon';
import UserAvatar from '../../avatar/UserAvatar';
import AdCounts from '../../ads/components/AdCounts';
import { AD_TYPE_LABELS } from '../../ads/constants';
import { formatTimeAgo } from '../../ads/formatTime';
import { imageUrl } from '../../ads/imageUtils';
import { categoryByDbId } from '../data/categories';
import type { AdSummary } from '../../../types/ad';
import styles from './FeedCard.module.css';

interface FeedCardProps {
  ad: AdSummary;
}

// 홈 화면의 광고 카드: 대표 사진 1장과 소개글을 크게 보여주고, 누르면 상세 화면으로 이동합니다.
export default function FeedCard({ ad }: FeedCardProps) {
  const category = categoryByDbId(ad.categoryId);

  return (
    <Link to={`/ads/${ad.id}`} className={styles.link}>
      <article className={styles.card}>
        <header className={styles.author}>
          <UserAvatar avatar={ad.authorAvatar} size={36} />
          <div className={styles.authorText}>
            <strong className={styles.nickname}>{ad.authorNickname ?? '알 수 없음'}</strong>
            <span className={styles.meta}>
              {ad.regionName || '전국'} · {formatTimeAgo(ad.createdAt)}
            </span>
          </div>
          <span className={styles.badge}>{AD_TYPE_LABELS[ad.type]}</span>
        </header>

        {ad.thumbPath ? (
          <img
            className={styles.photo}
            src={imageUrl(ad.thumbPath)}
            alt={ad.title}
            loading="lazy"
            width={640}
            height={480}
          />
        ) : (
          <div className={styles.noPhoto} style={{ background: `var(${category.tone})` }}>
            <Icon name={category.icon} size={44} />
          </div>
        )}

        <div className={styles.body}>
          <span className={styles.category}>{category.label}</span>
          <h3 className={styles.title}>{ad.title}</h3>
          {ad.excerpt && <p className={styles.excerpt}>{ad.excerpt}</p>}
          <div className={styles.counts}>
            <AdCounts ad={ad} />
          </div>
        </div>
      </article>
    </Link>
  );
}
