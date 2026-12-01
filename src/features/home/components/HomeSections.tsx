import { Link } from 'react-router-dom';
import Icon from '../../../components/ui/Icon';
import AdCounts from '../../ads/components/AdCounts';
import { formatTimeAgo } from '../../ads/formatTime';
import { imageUrl } from '../../ads/imageUtils';
import { categoryByDbId } from '../data/categories';
import type { AdSummary } from '../../../types/ad';
import styles from './HomeSections.module.css';

function Photo({ ad, className }: { ad: AdSummary; className: string }) {
  const category = categoryByDbId(ad.categoryId);
  return ad.thumbPath ? (
    <img className={className} src={imageUrl(ad.thumbPath)} alt={ad.title} loading="lazy" />
  ) : (
    <span className={className} style={{ background: `var(${category.tone})`, display: 'grid', placeItems: 'center' }}>
      <Icon name={category.icon} size={36} />
    </span>
  );
}

// ---------- 지금 가장 핫한 광고 ----------
function HotCard({ ad }: { ad: AdSummary }) {
  const category = categoryByDbId(ad.categoryId);
  return (
    <Link to={`/ads/${ad.id}`} className={styles.hotCard}>
      <div className={styles.hotPhotoWrap}>
        <Photo ad={ad} className={styles.hotPhoto} />
        <span className={styles.hotBadge}>{category.label}</span>
      </div>
      <h3 className={styles.hotTitle}>{ad.title}</h3>
      <p className={styles.hotMeta}>
        {ad.regionName || '전국'} · {formatTimeAgo(ad.createdAt)}
      </p>
      <AdCounts ad={ad} />
    </Link>
  );
}

interface HotSectionProps {
  ads: AdSummary[] | null; // null: 불러오는 중
}

export function HotSection({ ads }: HotSectionProps) {
  const hot = (ads ?? []).slice(0, 4);
  return (
    <section className={styles.card} aria-label="지금 가장 핫한 광고">
      <div className={styles.head}>
        <h2 className={styles.title}>
          <Icon name="flame" size={22} /> 지금 가장 핫한 광고
        </h2>
        <Link to="/explore?sort=popular" className={styles.more}>
          더보기 ›
        </Link>
      </div>
      {ads === null && <p className={styles.empty}>불러오는 중…</p>}
      {ads !== null && hot.length === 0 && (
        <p className={styles.empty}>아직 인기 광고가 없어요. 첫 광고를 올려 보세요!</p>
      )}
      {hot.length > 0 && (
        <div className={styles.hotRow}>
          {hot.map((ad) => (
            <HotCard key={ad.id} ad={ad} />
          ))}
        </div>
      )}
    </section>
  );
}

// ---------- 오늘의 발견 ----------
interface DiscoveryProps {
  ad: AdSummary | null;
  onRefresh: () => void;
}

export function DiscoveryCard({ ad, onRefresh }: DiscoveryProps) {
  return (
    <section className={styles.card} aria-label="오늘의 발견">
      <div className={styles.head}>
        <h2 className={styles.title}>
          <Icon name="star" size={22} /> 오늘의 발견
        </h2>
        <button type="button" className={styles.iconBtn} onClick={onRefresh} aria-label="다른 광고 보기">
          <Icon name="refresh" size={18} />
        </button>
      </div>
      {!ad ? (
        <p className={styles.empty}>사진이 있는 광고가 올라오면 여기에 소개해요.</p>
      ) : (
        <Link to={`/ads/${ad.id}`} className={styles.discovery}>
          <Photo ad={ad} className={styles.discoveryPhoto} />
          <div className={styles.discoveryText}>
            <strong>{ad.title}</strong>
            <span className={styles.hotMeta}>
              <Icon name="pin" size={14} /> {ad.regionName || '전국'}
            </span>
            <span className={styles.smallBtn}>자세히 보기 ›</span>
          </div>
        </Link>
      )}
    </section>
  );
}

// ---------- 내 주변 광고 ----------
export function NearbyCard() {
  return (
    <section className={styles.card} aria-label="내 주변 광고">
      <div className={styles.head}>
        <h2 className={styles.title}>
          <Icon name="pin" size={22} /> 내 주변 광고
        </h2>
        <Link to="/explore?near=1" className={styles.more}>
          더보기 ›
        </Link>
      </div>
      <div className={styles.nearby}>
        <img className={styles.mapArt} src="/home/map.webp" alt="" aria-hidden="true" loading="lazy" />
        <div>
          <p className={styles.nearbyText}>
            지금, 내 주변의
            <br />
            다양한 광고를 만나보세요!
          </p>
          <Link to="/explore?near=1" className={styles.smallBtn}>
            위치 보기 ›
          </Link>
        </div>
      </div>
    </section>
  );
}

// ---------- 인기 검색어 ----------
export function PopularSearchCard({ terms }: { terms: string[] }) {
  return (
    <section className={styles.card} aria-label="인기 검색어">
      <div className={styles.head}>
        <h2 className={styles.title}>
          <Icon name="search" size={22} /> 인기 검색어
        </h2>
      </div>
      {terms.length === 0 ? (
        <p className={styles.empty}>검색이 쌓이면 인기 검색어가 여기에 나와요.</p>
      ) : (
        <div className={styles.chips}>
          {terms.map((term) => (
            <Link key={term} to={`/explore?q=${encodeURIComponent(term)}`} className={styles.chip}>
              {term}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

// ---------- 인기 광고 TOP 5 ----------
export function TopAdsCard({ ads }: { ads: AdSummary[] | null }) {
  const top = [...(ads ?? [])].sort((a, b) => b.viewCount - a.viewCount).slice(0, 5);
  return (
    <section className={styles.card} aria-label="인기 광고 TOP 5">
      <div className={styles.head}>
        <h2 className={styles.title}>
          <Icon name="flame" size={22} /> 인기 광고 TOP 5
        </h2>
        <Link to="/explore?sort=popular" className={styles.more}>
          더보기 ›
        </Link>
      </div>
      {top.length === 0 ? (
        <p className={styles.empty}>{ads === null ? '불러오는 중…' : '아직 광고가 없어요.'}</p>
      ) : (
        <ol className={styles.topList}>
          {top.map((ad, index) => (
            <li key={ad.id}>
              <Link to={`/ads/${ad.id}`} className={styles.topItem}>
                <b className={styles.rank}>{index + 1}</b>
                <Photo ad={ad} className={styles.topPhoto} />
                <span className={styles.topTitle}>{ad.title}</span>
                <span className={styles.topViews}>
                  <Icon name="eye" size={14} /> {ad.viewCount}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

// ---------- 광고 올리기 안내 ----------
export function PromoBanner() {
  return (
    <section className={styles.promo} aria-label="광고 올리기 안내">
      <img className={styles.promoArt} src="/home/promo.webp" alt="" aria-hidden="true" loading="lazy" />
      <div className={styles.promoText}>
        <p>지금 바로</p>
        <strong>광고를 올려보세요!</strong>
        <span>단 1분이면 충분해요!</span>
        <Link to="/write" className={styles.promoBtn}>
          광고 등록하기 ›
        </Link>
      </div>
    </section>
  );
}
