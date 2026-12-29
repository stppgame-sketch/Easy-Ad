import { Link } from 'react-router-dom';
import Icon from '../../../components/ui/Icon';
import { AD_TYPE_LABELS } from '../../ads/constants';
import { formatAdTime } from '../../ads/formatTime';
import { imageUrl } from '../../ads/imageUtils';
import UserAvatar from '../../avatar/UserAvatar';
import { categoryByDbId } from '../data/categories';
import type { AdSummary } from '../../../types/ad';
import styles from './FeedCard.module.css';

interface FeedCardProps {
  ad: AdSummary;
}

const compact = (n: number) =>
  n >= 10000 ? `${(n / 10000).toFixed(1)}만` : n >= 1000 ? `${(n / 1000).toFixed(1)}천` : String(n);

// 광고 카드: 폰에서 한 화면에 3개쯤 보이도록 낮고 촘촘하게 만든 카드입니다.
// 사진(하트 표시) → 제목 → "종류 · 지역"과 조회수·추천수 한 줄. 누르면 상세 화면으로 이동합니다.
export default function FeedCard({ ad }: FeedCardProps) {
  const category = categoryByDbId(ad.categoryId);

  return (
    <Link to={`/ads/${ad.id}`} className={styles.link}>
      <article className={styles.card}>
        <div className={styles.photoWrap}>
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
              <Icon name={category.icon} size={36} />
            </div>
          )}
          <span className={styles.heart} aria-hidden="true">
            <Icon name="heart" size={22} />
          </span>
          {ad.authorNickname && (
            <span className={styles.author}>
              <span className={styles.avatarRing}>
                <UserAvatar avatar={ad.authorAvatar} size={60} className={styles.avatarImg} />
              </span>
              <span className={styles.authorName}>{ad.authorNickname}</span>
            </span>
          )}
        </div>

        <div className={styles.body}>
          <h3 className={styles.title}>{ad.title}</h3>
          <div className={styles.row}>
            <span className={styles.meta}>
              <strong className={styles.type}>{AD_TYPE_LABELS[ad.type]}</strong> · {ad.regionName || '전국'}
              <span className={styles.time}> · {formatAdTime(ad.createdAt, ad.bumpedAt)}</span>
            </span>
            <span className={styles.counts}>
              <span aria-label={`조회수 ${ad.viewCount}`}>
                <Icon name="eye" size={15} /> {compact(ad.viewCount)}
              </span>
              <span aria-label={`추천 ${ad.likeCount}`} className={styles.like}>
                <Icon name="heart" size={15} /> {compact(ad.likeCount)}
              </span>
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
