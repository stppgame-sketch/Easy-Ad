import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import AdCard from '../home/components/AdCard';
import GoalBar from '../points/GoalBar';
import { fetchMyAds } from './adsApi';
import type { AdSummary } from '../../types/ad';
import styles from './AdPages.module.css';

type LoadState = 'loading' | 'ready' | 'error';

export default function MyAdsPage() {
  const { user, loading } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState<LoadState>('loading');
  const [ads, setAds] = useState<AdSummary[]>([]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchMyAds(userId).then((list) => {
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
      <div className={styles.head}>
        <Link to="/my" className={styles.back} aria-label="마이로 돌아가기">
          ←
        </Link>
        <h1 className={styles.title}>내 광고 관리</h1>
      </div>

      <GoalBar linked />

      {state === 'loading' && <p className={styles.info}>불러오는 중…</p>}
      {state === 'error' && <p className={styles.info}>광고를 불러오지 못했어요.</p>}
      {state === 'ready' && ads.length === 0 && (
        <div className={styles.empty}>
          <p>아직 올린 광고가 없어요.</p>
          <Link to="/write" className={styles.cta}>
            첫 광고 올리기
          </Link>
        </div>
      )}
      {state === 'ready' && ads.length > 0 && (
        <div className={styles.list}>
          {ads.map((ad) => (
            <AdCard key={ad.id} ad={ad} />
          ))}
        </div>
      )}
    </section>
  );
}
