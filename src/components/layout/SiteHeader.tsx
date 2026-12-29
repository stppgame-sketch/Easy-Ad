import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../ui/Icon';
import UserAvatar from '../../features/avatar/UserAvatar';
import { fetchMyAvatar } from '../../features/avatar/avatarApi';
import { useAuth } from '../../features/auth/AuthContext';
import { useUnreadCount } from '../../features/notifications/useUnreadCount';
import { useRegion } from '../../features/region/RegionContext';
import { regionLabel } from '../../features/region/regionLabel';
import styles from './SiteHeader.module.css';

interface SiteHeaderProps {
  mobileVisible: boolean; // 모바일에서는 홈·탐색 화면에서만 보입니다. (PC 에서는 항상 보임)
}

export default function SiteHeader({ mobileVisible }: SiteHeaderProps) {
  const unread = useUnreadCount();
  const unreadText = unread > 9 ? '9+' : String(unread);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { selection } = useRegion();
  const [text, setText] = useState(params.get('q') ?? '');
  const [avatar, setAvatar] = useState<unknown>(null);
  const userId = user?.id;

  // 로그인한 사람의 아바타를 한 번 불러오고, 아바타를 저장하면 다시 불러옵니다.
  useEffect(() => {
    if (!userId) {
      setAvatar(null);
      return;
    }
    let active = true;
    const load = () =>
      fetchMyAvatar(userId).then((result) => {
        if (active && result.status === 'ok') setAvatar(result.raw);
      });
    void load();
    window.addEventListener('modu-ad:avatar-changed', load);
    return () => {
      active = false;
      window.removeEventListener('modu-ad:avatar-changed', load);
    };
  }, [userId]);

  // 주소의 검색어가 바뀌면(뒤로 가기 등) 입력칸도 맞춥니다.
  const urlQuery = params.get('q') ?? '';
  useEffect(() => {
    setText(urlQuery);
  }, [urlQuery]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const query = text.trim();
    navigate(query ? `/explore?q=${encodeURIComponent(query)}` : '/explore');
  }

  return (
    <header className={styles.header} data-mobile={mobileVisible ? 'on' : 'off'}>
      <div className={styles.inner}>
        <Link to="/" className={styles.logo} aria-label="모두의 광고 홈">
          <img className={styles.logoMark} src="/home/logo.webp" alt="" />
          <span className={styles.logoText}>
            <strong>모두의 광고</strong>
            <small>알리고, 찾고, 연결되는 곳!</small>
          </span>
        </Link>

        <Link to="/alerts" className={styles.bell} aria-label="알림">
          <Icon name="bell" size={24} />
          {unread > 0 && <span className={styles.badge}>{unreadText}</span>}
        </Link>

        <Link to="/region" className={styles.region} aria-label="지역 선택">
          <Icon name="pin" size={18} />
          <span>{regionLabel(selection)}</span>
          <Icon name="chevronDown" size={16} />
        </Link>

        <form className={styles.search} onSubmit={handleSearch} role="search">
          <Icon name="search" size={18} />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="어떤 광고를 찾으세요?"
            aria-label="광고 검색"
          />
        </form>

        <nav className={styles.nav} aria-label="주요 메뉴">
          <NavLink to="/" end className={styles.navItem}>
            <Icon name="home" size={22} />
            <span>홈</span>
          </NavLink>
          <Link to="/explore?sort=popular" className={styles.navItem}>
            <Icon name="flame" size={22} />
            <span>인기</span>
          </Link>
          <NavLink to="/favorites" className={styles.navItem}>
            <Icon name="star" size={22} />
            <span>관심</span>
          </NavLink>
          <NavLink to="/alerts" className={styles.navItem}>
            <Icon name="bell" size={22} />
            <span>알림</span>
            {unread > 0 && <span className={styles.badge}>{unreadText}</span>}
          </NavLink>
        </nav>

        <div className={styles.actions}>
          {user ? (
            <Link to="/my" className={styles.me} aria-label="마이 페이지">
              <UserAvatar avatar={avatar} size={42} className={styles.meAvatar} />
            </Link>
          ) : (
            <Link to="/login" className={styles.login}>
              로그인
            </Link>
          )}
          <Link to="/write" className={styles.cta}>
            <svg className={styles.pencil} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            무료 광고하기 ✨
          </Link>
        </div>
      </div>
    </header>
  );
}
