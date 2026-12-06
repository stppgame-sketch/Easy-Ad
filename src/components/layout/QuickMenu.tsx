import { Link, useLocation } from 'react-router-dom';
import Icon from '../ui/Icon';
import type { IconName } from '../ui/Icon';
import styles from './QuickMenu.module.css';

const ITEMS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: '홈', icon: 'home' },
  { to: '/explore', label: '탐색', icon: 'search' },
  { to: '/write', label: '광고하기', icon: 'plus' },
  { to: '/favorites', label: '찜', icon: 'heart' },
  { to: '/my', label: 'MY', icon: 'user' },
];

// 폰 화면 하단 메뉴를 없애고, 대신 화면 중간(광고 5개 아래)에 놓이는 메뉴입니다. (PC 에서는 상단 메뉴가 있어 숨김)
export default function QuickMenu() {
  // 홈 화면에서는 "홈" 버튼이 필요 없어서 빼고, 나머지 화면(MY·찜·알림 등)에서는 맨 왼쪽에 보여줍니다.
  const { pathname } = useLocation();
  const items = pathname === '/' ? ITEMS.filter((item) => item.to !== '/') : ITEMS;

  return (
    <nav
      className={styles.menu}
      style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}
      aria-label="바로가기 메뉴"
    >
      {items.map((item) => (
        <Link key={item.to} to={item.to} className={item.to === '/write' ? `${styles.item} ${styles.write}` : styles.item}>
          <span className={styles.icon}>
            <Icon name={item.icon} size={item.to === '/write' ? 26 : 24} strokeWidth={item.to === '/write' ? 2.6 : 2} />
          </span>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
