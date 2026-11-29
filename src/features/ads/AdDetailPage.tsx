import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import UserAvatar from '../avatar/UserAvatar';
import { useAuth } from '../auth/AuthContext';
import { categoryByDbId } from '../home/data/categories';
import { AD_TYPE_LABELS } from './constants';
import MapLinks from '../map/MapLinks';
import MapView from '../map/MapView';
import { deleteAd, fetchAdDetail } from './adsApi';
import { formatTimeAgo } from './formatTime';
import { imageUrl } from './imageUtils';
import type { AdDetail } from '../../types/ad';
import styles from './AdDetailPage.module.css';

type LoadState = 'loading' | 'ready' | 'missing';

// 연락처가 http(s) 주소일 때만 눌러서 열 수 있는 링크로 보여줍니다.
const isWebLink = (text: string) => /^https?:\/\/\S+$/i.test(text);

export default function AdDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [state, setState] = useState<LoadState>('loading');
  const [ad, setAd] = useState<AdDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);

  const point = useMemo(
    () => (ad && ad.lat !== null && ad.lng !== null ? { lat: ad.lat, lng: ad.lng } : null),
    [ad],
  );

  useEffect(() => {
    let active = true;
    fetchAdDetail(id).then((detail) => {
      if (!active) return;
      setAd(detail);
      setState(detail ? 'ready' : 'missing');
    });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleDelete() {
    if (!ad || busy) return;
    if (!window.confirm('이 광고를 삭제할까요? 되돌릴 수 없어요.')) return;
    setBusy(true);
    setMessage(null);
    const error = await deleteAd(ad.id);
    setBusy(false);
    if (error) {
      setMessage(error);
      return;
    }
    navigate('/', { replace: true });
  }

  if (state === 'loading') return <p className={styles.info}>불러오는 중…</p>;
  if (state === 'missing' || !ad) {
    return (
      <div className={styles.page}>
        <p className={styles.info}>광고를 찾을 수 없어요. 삭제되었거나 볼 수 없는 광고예요.</p>
        <Link to="/" className={styles.homeLink}>
          홈으로
        </Link>
      </div>
    );
  }

  const category = categoryByDbId(ad.categoryId);
  const mine = user?.id === ad.authorId;

  return (
    <article className={styles.page}>
      <div className={styles.head}>
        <Link to="/" className={styles.back} aria-label="홈으로">
          ←
        </Link>
      </div>

      {ad.images.length > 0 && (
        <div className={styles.gallery}>
          {ad.images.map((path, index) => (
            <img
              key={path}
              className={styles.photo}
              src={imageUrl(path)}
              alt={`${ad.title} 사진 ${index + 1}`}
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          ))}
        </div>
      )}

      <div className={styles.card}>
        <div className={styles.badges}>
          <span className={styles.badge}>{AD_TYPE_LABELS[ad.type]}</span>
          <span className={styles.category}>{category.label}</span>
          {ad.status === 'hidden' && <span className={styles.hidden}>숨김</span>}
        </div>
        <h1 className={styles.title}>{ad.title}</h1>
        <p className={styles.meta}>
          <span>{ad.regionName}</span>
          <span>{formatTimeAgo(ad.createdAt)}</span>
          <span className={styles.author}>
            <UserAvatar avatar={ad.authorAvatar} size={24} />
            {ad.authorNickname ?? '알 수 없음'}
          </span>
        </p>
        <p className={styles.body}>{ad.body}</p>

        {ad.contact && (
          <div className={styles.contact}>
            <span className={styles.contactLabel}>연락처</span>
            {isWebLink(ad.contact) ? (
              <a href={ad.contact} target="_blank" rel="noopener noreferrer">
                {ad.contact}
              </a>
            ) : (
              <span>{ad.contact}</span>
            )}
          </div>
        )}

        {point && ad && (
          <div className={styles.place}>
            <span className={styles.contactLabel}>위치</span>
            {ad.addressText && <span>{ad.addressText}</span>}
            {mapOpen ? (
              <MapView mode="view" value={point} />
            ) : (
              <button type="button" className={styles.mapToggle} onClick={() => setMapOpen(true)}>
                지도 보기
              </button>
            )}
            <MapLinks
              lat={point.lat}
              lng={point.lng}
              name={ad.title}
              query={ad.addressText || ad.title}
            />
          </div>
        )}

        {mine && (
          <div className={styles.actions}>
            <Link to={`/ads/${ad.id}/edit`} className={styles.edit}>
              수정
            </Link>
            <button
              type="button"
              className={styles.delete}
              onClick={handleDelete}
              disabled={busy}
            >
              {busy ? '삭제 중…' : '삭제'}
            </button>
          </div>
        )}
        {message && <p className={styles.error}>{message}</p>}
      </div>
    </article>
  );
}
