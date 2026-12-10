import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { User } from '@supabase/supabase-js';
import UserAvatar from '../avatar/UserAvatar';
import { signOut } from '../auth/authApi';
import { providerLabel } from '../auth/providerLabel';
import { CATEGORIES } from '../home/data/categories';
import GoalBar from '../points/GoalBar';
import { usePoints } from '../points/PointsContext';
import { supabase } from '../../lib/supabase';
import styles from './ProfileCard.module.css';

interface ProfileCardProps {
  user: User;
}

const MENU = [
  { to: '/my/ads', label: '내 광고 관리', icon: '📣', bg: 'var(--blue-100)' },
  { to: '/my/points', label: '내 포인트', icon: '⭐', bg: 'var(--yellow-100)' },
  { to: '/my/avatar', label: '아바타 꾸미기', icon: '🎨', bg: 'var(--lavender-100)' },
  { to: '/my/edit', label: '프로필 수정', icon: '✏️', bg: 'var(--mint-100)' },
  { to: '/alerts', label: '알림', icon: '🔔', bg: 'var(--peach-100)' },
  { to: '/favorites', label: '찜한 광고', icon: '❤️', bg: 'var(--pink-100)' },
];

interface CardProfile {
  nickname: string;
  interests: string[];
  avatarConfig: unknown;
}

// 로그인한 사용자의 프로필 카드
export default function ProfileCard({ user }: ProfileCardProps) {
  const [profile, setProfile] = useState<CardProfile | null>(null);
  const userId = user.id;
  const { status, attendance, checking, checkIn } = usePoints();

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

  const balance = status?.balance;
  const checked = attendance?.checkedToday ?? false;

  return (
    <section className={styles.wrap} aria-label="내 프로필">
      <div className={styles.hero}>
        <div className={styles.avatarRing}>
          <UserAvatar avatar={profile?.avatarConfig} variant="full" size={116} />
        </div>
        <p className={styles.nickname}>{profile?.nickname ?? '불러오는 중…'}</p>
        <p className={styles.provider}>
          {linked.length > 1
            ? `${linked.map(providerLabel).join('·')} 로그인 연결 계정`
            : `${providerLabel(provider)} 계정`}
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
      </div>

      <div className={styles.panel}>
        <div className={styles.panelTop}>
          <Link to="/my/points" className={styles.points}>
            <span className={styles.pointsLabel}>내 포인트</span>
            <strong className={styles.pointsValue}>{balance !== undefined ? `${balance.toLocaleString()}P` : '—'}</strong>
          </Link>
          <button type="button" className={styles.attend} onClick={checkIn} disabled={checked || checking}>
            {checked ? '✅ 출석 완료' : checking ? '확인 중…' : '📅 출석체크'}
          </button>
        </div>
        {status && status.expiringSoon > 0 && (
          <p className={styles.soon}>⏳ {status.expiringSoon.toLocaleString()}P가 3일 안에 사라져요</p>
        )}
        <GoalBar />
      </div>

      <nav className={styles.grid} aria-label="마이 메뉴">
        {MENU.map((item) => (
          <Link key={item.to} to={item.to} className={styles.tile}>
            <span className={styles.tileIcon} style={{ background: item.bg }} aria-hidden="true">
              {item.icon}
            </span>
            <span className={styles.tileLabel}>{item.label}</span>
          </Link>
        ))}
      </nav>

      <button type="button" className={styles.logout} onClick={() => signOut()}>
        로그아웃
      </button>
    </section>
  );
}
