import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useAdDraft } from './AdDraftContext';
import AdForm from './components/AdForm';
import type { AdFormValues } from './components/AdForm';
import { createAd } from './adsApi';
import type { PreparedPhoto } from './imageUtils';
import styles from './AdPages.module.css';

export default function WritePage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const { clear } = useAdDraft();

  if (loading) return <p className={styles.info}>확인 중…</p>;
  // 로그인하지 않았다면 로그인 화면으로 보냅니다.
  if (!user) return <Navigate to="/login" replace />;
  const userId = user.id;

  async function handleSubmit(
    values: AdFormValues,
    photos: PreparedPhoto[],
  ): Promise<string | null> {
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
      <AdForm mode="create" submitLabel="등록하기" onSubmit={handleSubmit} />
    </section>
  );
}
