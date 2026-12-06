import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { categoryByDbId } from '../home/data/categories';
import AdForm from './components/AdForm';
import type { AdFormValues } from './components/AdForm';
import { fetchAdDetail, updateAd, updateAdPhotos, updateAdRegion } from './adsApi';
import type { EditablePhoto } from './photoTypes';
import type { AdDetail } from '../../types/ad';
import styles from './AdPages.module.css';

type LoadState = 'loading' | 'ready' | 'missing';

export default function AdEditPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [state, setState] = useState<LoadState>('loading');
  const [ad, setAd] = useState<AdDetail | null>(null);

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

  if (loading || state === 'loading') return <p className={styles.info}>불러오는 중…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (state === 'missing' || !ad) {
    return <p className={styles.info}>광고를 찾을 수 없어요.</p>;
  }
  if (ad.authorId !== user.id) {
    return <p className={styles.info}>내가 올린 광고만 수정할 수 있어요.</p>;
  }
  const original = ad;
  const initialPhotos: EditablePhoto[] = original.imageRows.map((row, index) => ({
    kind: 'existing',
    key: `old-${index}-${row.path}`,
    path: row.path,
    thumbPath: row.thumbPath,
  }));

  async function handleSubmit(values: AdFormValues): Promise<string | null> {
    const result = await updateAd(original.id, original, {
      type: values.type,
      category: values.category,
      title: values.title,
      body: values.body,
      contact: values.contact,
      location: values.location,
      place: values.place,
    });
    if (result.error) return result.error;

    // 지역과 사진은 바뀐 경우에만 따로 저장합니다. (둘 다 서버가 한 번에 안전하게 처리)
    const regionError = await updateAdRegion(original.id, original.region, values.region);
    if (regionError) return regionError;
    const photoError = await updateAdPhotos(
      original.authorId,
      original.id,
      original.imageRows,
      values.photoItems,
    );
    if (photoError) return photoError;

    navigate(`/ads/${original.id}`, { replace: true });
    return null;
  }

  return (
    <section className={styles.page}>
      <div className={styles.head}>
        <Link to={`/ads/${original.id}`} className={styles.back} aria-label="광고로 돌아가기">
          ←
        </Link>
        <h1 className={styles.title}>광고 수정</h1>
      </div>
      <AdForm
        mode="edit"
        initialRegion={original.region}
        initialPhotos={initialPhotos}
        initialPlace={original.addressText ?? ''}
        initialLocation={
          original.lat !== null && original.lng !== null
            ? { lat: original.lat, lng: original.lng, addressText: original.addressText ?? '' }
            : null
        }
        initial={{
          type: original.type,
          category: categoryByDbId(original.categoryId).id,
          title: original.title,
          body: original.body,
          contact: original.contact ?? '',
        }}
        submitLabel="저장하기"
        onSubmit={handleSubmit}
      />
    </section>
  );
}
