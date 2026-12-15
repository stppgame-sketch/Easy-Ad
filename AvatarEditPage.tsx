import { useEffect, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { clearAuthorCache } from '../ads/adsApi';
import { useAuth } from '../auth/AuthContext';
import { useIsAdmin } from '../auth/useIsAdmin';
import { fetchAvatarPrices } from '../moderation/adminToolsApi';
import { usePoints } from '../points/PointsContext';
import { announcePointsChanged } from '../points/pointsApi';
import './kitAvatar'; // <avatar-closet> 등록
import styles from './AvatarEditPage.module.css';

interface ClosetItem {
  id: string;
  price: number;
}
type ClosetElement = HTMLElement & {
  supabase?: unknown;
  owned?: string[];
  has?: (this: ClosetElement, item: ClosetItem) => boolean;
};

// 아바타 옷장: 아이템을 포인트로 사거나 무료 아이템으로 꾸미고 "프로필에 적용"
export default function AvatarEditPage() {
  const { user, loading } = useAuth();
  const { notify } = usePoints();
  const holder = useRef<HTMLDivElement>(null);
  const userId = user?.id ?? null;
  const isAdmin = useIsAdmin();

  useEffect(() => {
    const box = holder.current;
    if (!box || !userId || !supabase) return;
    const client = supabase;
    const closet = document.createElement('avatar-closet') as ClosetElement;
    let timer: number | undefined;
    let cancelled = false;

    const onSaved = () => {
      clearAuthorCache(); // 광고 목록의 작성자 아바타에도 바로 반영
      window.dispatchEvent(new Event('modu-ad:avatar-changed')); // 상단 내 아바타 갱신
      announcePointsChanged();
      notify('프로필에 적용했어요!');
    };
    // 구매 등으로 포인트가 바뀌었을 수 있어 클릭 뒤 잠시 후 숫자를 다시 불러옵니다.
    const onClick = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(announcePointsChanged, 1500);
    };

    closet.addEventListener('avatar-saved', onSaved);
    closet.addEventListener('click', onClick);
    box.appendChild(closet);

    // 가격은 서버 가격표(관리자가 바꿀 수 있음)를 따릅니다. 키트 원본은 수정하지 않고,
    // 키트가 아이템을 그릴 때마다 부르는 has() 를 이 화면에서만 바꿔서 서버 가격과 관리자 무료 사용을 반영합니다.
    void fetchAvatarPrices().then((prices) => {
      if (cancelled) return;
      closet.has = function (this: ClosetElement, item: ClosetItem): boolean {
        const price = prices?.get(item.id);
        if (price !== undefined) item.price = price;
        return isAdmin || item.price === 0 || (this.owned ?? []).includes(item.id);
      };
      closet.supabase = client; // 이때 옷장이 내 포인트·보유 아이템을 불러옵니다.
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      closet.removeEventListener('avatar-saved', onSaved);
      closet.removeEventListener('click', onClick);
      closet.remove();
    };
  }, [userId, notify, isAdmin]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <section className={styles.page}>
      <div className={styles.head}>
        <Link to="/my" className={styles.back} aria-label="마이로 돌아가기">
          ←
        </Link>
        <h1 className={styles.title}>아바타 꾸미기</h1>
      </div>
      <p className={styles.account}>
        무료 아이템은 마음대로 바꿀 수 있고, 유료 아이템(보유 표시가 없는 것)은 포인트로 한 번 사면 계속 쓸 수 있어요.
        꾸민 뒤 "프로필에 적용"을 눌러야 저장돼요.
      </p>
      {!supabase && <p className={styles.info}>서버 연결 정보가 없어요.</p>}
      <div ref={holder} className={styles.maker} />
    </section>
  );
}
