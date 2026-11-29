import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import UserAvatar from '../avatar/UserAvatar';
import { signOut } from '../auth/authApi';
import { CATEGORIES } from '../home/data/categories';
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

const PROVIDER_LABELS: Record<string, string> = {
  google: '구글',
  kakao: '카카오',
};

// 로그인한 사용자의 프로필 카드
export default function ProfileCard({ user }: ProfileCardProps) {
  const [profile, setProfile] = useState<CardProfile | null>(null);
  const userId = user.id;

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

  const provider = String(user.app_metadata?.provider ?? '');
  const labels = (profile?.interests ?? [])
    .map((id) => CATEGORIES.find((category) => category.id === id)?.label)
    .filter((label): label is string => Boolean(label));

  return (
    <section className={styles.card} aria-label="내 프로필">
      <UserAvatar avatar={profile?.avatarConfig} variant="full" size={150} />
      <p className={styles.nickname}>{profile?.nickname ?? '불러오는 중…'}</p>
      <p className={styles.provider}>
        {PROVIDER_LABELS[provider] ?? '소셜'} 계정으로 로그인했어요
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
