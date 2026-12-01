import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { fetchLikedAds } from '../ads/adsApi';
import { useAuth } from '../auth/AuthContext';
import FeedCard from '../home/components/FeedCard';
import type { AdSummary } from '../../types/ad';
import styles from './FavoritesPage.module.css';

type LoadState = 'loading' | 'ready' | 'error';

// 내가 추천(하트)한 광고 모음
export default function FavoritesPage() {
  const { user, loading } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState<LoadState>('loading');
  const [ads, setAds] = useState<AdSummary[]>([]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchLikedAds(userId).then((list) => {
      if (!active) return;
      if (!list) {
        setState('error');
        return;
      }
      setAds(list);
      setState('ready');
    });
    return () => {
      active = false;
    };
  }, [userId]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>찜한 광고</h1>
      {state === 'loading' && <p className={styles.info}>불러오는 중…</p>}
      {state === 'error' && <p className={styles.info}>찜한 광고를 불러오지 못했어요.</p>}
      {state === 'ready' && ads.length === 0 && (
        <div className={styles.empty}>
          <p>아직 찜한 광고가 없어요. 마음에 드는 광고에서 ♥ 를 눌러 보세요.</p>
          <Link to="/explore" className={styles.btn}>
            광고 둘러보기
          </Link>
        </div>
      )}
      {state === 'ready' && ads.length > 0 && (
        <div className={styles.grid}>
          {ads.map((ad) => (
            <FeedCard key={ad.id} ad={ad} />
          ))}
        </div>
      )}
    </section>
  );
}
