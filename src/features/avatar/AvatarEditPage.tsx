import { useEffect, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { clearAuthorCache } from '../ads/adsApi';
import { useAuth } from '../auth/AuthContext';
import { usePoints } from '../points/PointsContext';
import { announcePointsChanged } from '../points/pointsApi';
import './kitAvatar'; // <avatar-closet> 등록
import styles from './AvatarEditPage.module.css';

type ClosetElement = HTMLElement & { supabase?: unknown };

// 아바타 옷장: 아이템을 포인트로 사거나 무료 아이템으로 꾸미고 "프로필에 적용"
export default function AvatarEditPage() {
  const { user, loading } = useAuth();
  const { notify } = usePoints();
  const holder = useRef<HTMLDivElement>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    const box = holder.current;
    if (!box || !userId || !supabase) return;
    const closet = document.createElement('avatar-closet') as ClosetElement;
    closet.supabase = supabase;
    let timer: number | undefined;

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
    return () => {
      window.clearTimeout(timer);
      closet.removeEventListener('avatar-saved', onSaved);
      closet.removeEventListener('click', onClick);
      closet.remove();
    };
  }, [userId, notify]);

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
