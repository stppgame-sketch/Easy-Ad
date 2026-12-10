import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import UserAvatar from '../avatar/UserAvatar';
import { signOut } from '../auth/authApi';
import { providerLabel } from '../auth/providerLabel';
import { CATEGORIES } from '../home/data/categories';
import { usePoints } from '../points/PointsContext';
import { supabase } from '../../lib/supabase';
import styles from './ProfileCard.module.css';

interface ProfileCardProps {
  user: User;
}

interface CardProfile {
  nickname: string;
  interests: string[];
  avatarConfig: unknown;
}

// 로그인한 사용자의 프로필 카드
export default function ProfileCard({ user }: ProfileCardProps) {
  const [profile, setProfile] = useState<CardProfile | null>(null);
  const userId = user.id;
  const { status } = usePoints();

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase
      .from('profiles')
      .select('nickname, interests, avatar_config')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active && data) {
          setProfile({
            nickname: data.nickname,
            interests: data.interests ?? [],
            avatarConfig: data.avatar_config,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [userId]);

  // 이 계정에 연결된 로그인 방식들 (구글과 카카오로 따로 가입하면 서로 다른 계정이 됩니다)
  const linked = (user.identities ?? []).map((identity) => identity.provider);
  const provider = linked[0] ?? String(user.app_metadata?.provider ?? '');
  const labels = (profile?.interests ?? [])
    .map((id) => CATEGORIES.find((category) => category.id === id)?.label)
    .filter((label): label is string => Boolean(label));

  return (
    <section className={styles.card} aria-label="내 프로필">
      <UserAvatar avatar={profile?.avatarConfig} variant="full" size={150} />
      <p className={styles.nickname}>{profile?.nickname ?? '불러오는 중…'}</p>
      <p className={styles.provider}>
        {linked.length > 1
          ? `${linked.map(providerLabel).join('·')} 로그인이 연결된 계정이에요`
          : `${providerLabel(provider)} 계정으로 로그인했어요`}
      </p>

      {labels.length > 0 && (
        <ul className={styles.tags} aria-label="관심 분야">
          {labels.map((label) => (
            <li key={label} className={styles.tag}>
              {label}
            </li>
          ))}
        </ul>
      )}

      <Link to="/my/avatar" className={styles.manage}>
        아바타 꾸미기
      </Link>
      <Link to="/my/points" className={styles.manage}>
        내 포인트{status ? ` ${status.balance.toLocaleString()}P` : ''}
      </Link>
      <Link to="/my/ads" className={styles.manage}>
        내 광고 관리
      </Link>

      <div className={styles.actions}>
        <Link to="/my/edit" className={styles.edit}>
          프로필 수정
        </Link>
        <button type="button" className={styles.logout} onClick={() => signOut()}>
          로그아웃
        </button>
      </div>
    </section>
  );
}
