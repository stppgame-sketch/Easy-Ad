import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { fetchMyProfile } from '../profile/profileApi';
import GoalBar from '../points/GoalBar';
import { usePoints } from '../points/PointsContext';
import { useAdDraft } from './AdDraftContext';
import AdForm from './components/AdForm';
import type { AdFormValues } from './components/AdForm';
import { createAd } from './adsApi';
import type { PreparedPhoto } from './imageUtils';
import styles from './AdPages.module.css';

type NameState = 'checking' | 'ok' | 'missing';

export default function WritePage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { clear } = useAdDraft();
  const { status } = usePoints();
  const [nameState, setNameState] = useState<NameState>('checking');
  const userId = user?.id;

  // 이름(실명)은 필수입니다. 비어 있으면 프로필에서 먼저 입력하도록 안내합니다.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchMyProfile(userId).then((profile) => {
      if (!active) return;
      setNameState(profile && profile.name.trim() === '' ? 'missing' : 'ok');
    });
    return () => {
      active = false;
    };
  }, [userId]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  // 로그인하지 않았다면 로그인 화면으로 보냅니다.
  if (!userId) return <Navigate to="/login" replace />;
  if (nameState === 'checking') return <p className={styles.info}>확인 중…</p>;

  if (nameState === 'missing') {
    return (
      <section className={styles.page}>
        <div className={styles.head}>
          <Link to="/" className={styles.back} aria-label="홈으로">
            ←
          </Link>
          <h1 className={styles.title}>광고 등록</h1>
        </div>
        <p className={styles.info}>
          광고를 올리려면 프로필에 이름(실명)을 먼저 입력해 주세요.
          <br />
          이름은 다른 사람에게 보이지 않아요.
        </p>
        <Link to="/my/edit" className={styles.actionLink}>
          프로필에서 이름 입력하기
        </Link>
      </section>
    );
  }

  async function handleSubmit(
    values: AdFormValues,
    photos: PreparedPhoto[],
  ): Promise<string | null> {
    if (!userId) return '로그인이 필요해요.';
    const result = await createAd(
      userId,
      {
        type: values.type,
        category: values.category,
        title: values.title,
        body: values.body,
        contact: values.contact,
        region: values.region,
        location: values.location,
        place: values.place,
      },
      photos,
    );
    if ('error' in result) return result.error;
    clear(); // 등록을 마쳤으니 쓰던 내용을 비웁니다.
    navigate(`/ads/${result.id}`, { replace: true });
    return null;
  }

  return (
    <section className={styles.page}>
      <div className={styles.head}>
        <Link to="/" className={styles.back} aria-label="홈으로">
          ←
        </Link>
        <h1 className={styles.title}>광고 등록</h1>
      </div>
      <GoalBar linked />
      <p className={styles.info}>
        광고를 올리면 300P가 사용돼요.
        {status ? ` (내 포인트 ${status.balance.toLocaleString()}P)` : ''}{' '}
        {status && status.balance < 300 && <Link to="/my/points">포인트 받는 방법</Link>}
      </p>
      <AdForm mode="create" submitLabel="등록하기" onSubmit={handleSubmit} />
    </section>
  );
}
