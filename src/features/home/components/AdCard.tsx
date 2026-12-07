import { Link } from 'react-router-dom';
import Icon from '../../../components/ui/Icon';
import { AD_TYPE_LABELS } from '../../ads/constants';
import { formatAdTime, isExpired } from '../../ads/formatTime';
import { imageUrl } from '../../ads/imageUtils';
import { categoryByDbId } from '../data/categories';
import type { AdSummary } from '../../../types/ad';
import styles from './AdCard.module.css';

interface AdCardProps {
  ad: AdSummary;
}

// 광고 목록의 카드 한 장. 누르면 상세 화면으로 이동합니다.
export default function AdCard({ ad }: AdCardProps) {
  const category = categoryByDbId(ad.categoryId);
  return (
    <Link to={`/ads/${ad.id}`} className={styles.link}>
      <article className={styles.card}>
        <div
          className={styles.thumb}
          style={{ background: `var(${category.tone})` }}
        >
          {ad.thumbPath ? (
            <img
              className={styles.image}
              src={imageUrl(ad.thumbPath)}
              alt=""
              loading="lazy"
              width={84}
              height={84}
            />
          ) : (
            <Icon name={category.icon} size={30} />
          )}
        </div>
        <div className={styles.body}>
          <h3 className={styles.title}>{ad.title}</h3>
          <p className={styles.meta}>
            <span>{ad.regionName}</span>
            <span className={styles.time}>{formatAdTime(ad.createdAt, ad.bumpedAt)}</span>
          </p>
          <div className={styles.foot}>
            <span className={styles.badge}>{AD_TYPE_LABELS[ad.type]}</span>
            <span className={styles.category}>{category.label}</span>
            {ad.status === 'hidden' && <span className={styles.hidden}>숨김</span>}
            {isExpired(ad.expiresAt) && <span className={styles.expired}>만료</span>}
          </div>
        </div>
      </article>
    </Link>
  );
}
